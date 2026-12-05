import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../../core/network/supabase_service.dart';
import 'shift_provider.dart';

/// A night out rest: paid time stopped at [startedAt]; the new day can start
/// from [until]. The rest itself keeps running until the driver ends it by
/// starting that new day, however much longer that is.
class NightRest {
  final DateTime startedAt;
  final DateTime until;
  final String status;

  const NightRest({required this.startedAt, required this.until, this.status = 'pending'});

  bool get isRunning => DateTime.now().isBefore(until);
  Duration get length => until.difference(startedAt);

  /// Mock mode has no database to read the rest back from.
  static NightRest? mock;

  /// The rest recorded on the driver's latest shift, if that is how it ended.
  static Future<NightRest?> fetch() async {
    if (SupabaseService.isMockMode) return mock;
    final driverId = SupabaseService.currentDriverId;
    if (driverId == null) return null;
    final row = await SupabaseService.client
        .from('shifts')
        .select('rest_started_at, rest_until, night_out_status')
        .eq('driver_id', driverId)
        .order('start_time', ascending: false)
        .limit(1)
        .maybeSingle();
    final from = DateTime.tryParse(row?['rest_started_at']?.toString() ?? '');
    final until = DateTime.tryParse(row?['rest_until']?.toString() ?? '');
    if (from == null || until == null) return null;
    // The driver ends the rest. Only a long abandoned one is dropped.
    if (DateTime.now().difference(until) > const Duration(days: 7)) return null;
    return NightRest(startedAt: from.toLocal(), until: until.toLocal(), status: (row?['night_out_status'] as String?) ?? 'pending');
  }
}

/// Null while a shift is running; reloaded when the shift changes.
final nightRestProvider = FutureProvider.autoDispose<NightRest?>((ref) async {
  final activeId = ref.watch(shiftProvider.select((s) => s.activeShift?.id));
  if (activeId != null) return null;
  return NightRest.fetch();
});

String _clock(Duration d) {
  final s = d.isNegative ? 0 : d.inSeconds;
  String two(int n) => n.toString().padLeft(2, '0');
  return '${two(s ~/ 3600)}:${two((s % 3600) ~/ 60)}:${two(s % 60)}';
}

String _when(DateTime t) => DateFormat('EEE d MMM, HH:mm').format(t);

String _hours(double h) => h == h.roundToDouble() ? '${h.round()} h' : '${h.floor()} h ${((h - h.floor()) * 60).round()} min';

/// Asks how long the rest is. Returns the hours, or null if cancelled.
Future<double?> showNightOutSheet(BuildContext context) => showModalBottomSheet<double>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _NightOutSheet(),
    );

class _NightOutSheet extends StatefulWidget {
  const _NightOutSheet();

  @override
  State<_NightOutSheet> createState() => _NightOutSheetState();
}

class _NightOutSheetState extends State<_NightOutSheet> {
  double _hoursPicked = 11;
  bool _custom = false;
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  Widget _choice(String title, String note, bool selected, VoidCallback onTap) => Expanded(
        child: GestureDetector(
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOut,
            padding: const EdgeInsets.symmetric(vertical: 12),
            decoration: BoxDecoration(
              color: selected ? Colors.white : Colors.white.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(14),
              boxShadow: selected ? [BoxShadow(color: const Color(0xFFFF6B6B).withValues(alpha: 0.55), blurRadius: 14)] : const [],
            ),
            child: Column(
              children: [
                Text(title, style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 18, color: selected ? const Color(0xFF111111) : Colors.white)),
                Text(note, style: GoogleFonts.outfit(fontSize: 11, color: selected ? const Color(0xFF555555) : Colors.white70)),
              ],
            ),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final until = now.add(Duration(minutes: (_hoursPicked * 60).round()));
    return _NightPanel(
      padding: EdgeInsets.fromLTRB(20, 16, 20, 20 + MediaQuery.of(context).padding.bottom),
      radius: const BorderRadius.vertical(top: Radius.circular(24)),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Center(child: _Moon(size: 54)),
            const SizedBox(height: 8),
            Text('NIGHT OUT', textAlign: TextAlign.center, style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 20, letterSpacing: 2, color: Colors.white)),
            Text('Your paid time stops now. How long is your rest?', textAlign: TextAlign.center, style: GoogleFonts.outfit(fontSize: 13, color: Colors.white70)),
            const SizedBox(height: 16),
            Row(
              children: [
                _choice('9 h', 'Reduced rest', !_custom && _hoursPicked == 9, () => setState(() { _custom = false; _hoursPicked = 9; })),
                const SizedBox(width: 10),
                _choice('11 h', 'Regular rest', !_custom && _hoursPicked == 11, () => setState(() { _custom = false; _hoursPicked = 11; })),
                const SizedBox(width: 10),
                _choice('Own', 'Choose hours', _custom, () => setState(() => _custom = true)),
              ],
            ),
            AnimatedSize(
              duration: const Duration(milliseconds: 250),
              curve: Curves.easeOut,
              child: !_custom
                  ? const SizedBox(width: double.infinity)
                  : Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Row(
                        children: [
                          IconButton(onPressed: _hoursPicked > 1 ? () => setState(() => _hoursPicked = math.max(1, _hoursPicked - 0.5)) : null, icon: const Icon(Icons.remove_circle_outline, color: Colors.white)),
                          Expanded(
                            child: Slider(
                              value: _hoursPicked,
                              min: 1,
                              max: 72,
                              divisions: 142,
                              activeColor: const Color(0xFFCC0000),
                              inactiveColor: Colors.white24,
                              onChanged: (v) => setState(() => _hoursPicked = v),
                            ),
                          ),
                          IconButton(onPressed: _hoursPicked < 72 ? () => setState(() => _hoursPicked = math.min(72, _hoursPicked + 0.5)) : null, icon: const Icon(Icons.add_circle_outline, color: Colors.white)),
                        ],
                      ),
                    ),
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(14)),
              child: Column(
                children: [
                  Text('${_hours(_hoursPicked)} rest. You can insert your card and start a new day at', textAlign: TextAlign.center, style: GoogleFonts.outfit(fontSize: 12, color: Colors.white70)),
                  const SizedBox(height: 4),
                  AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    child: Text(_when(until), key: ValueKey(_when(until)), style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 24, color: Colors.white)),
                  ),
                  Text('Time stops at ${DateFormat('HH:mm:ss').format(now)}', style: GoogleFonts.outfit(fontSize: 11.5, color: Colors.white54)),
                ],
              ),
            ),
            const SizedBox(height: 14),
            ElevatedButton.icon(
              onPressed: () => Navigator.pop(context, _hoursPicked),
              icon: const Icon(Icons.pause_circle_filled_rounded),
              label: Text('PAUSE MY TIME & START REST', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, letterSpacing: 0.5)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFCC0000),
                foregroundColor: Colors.white,
                minimumSize: const Size(double.infinity, 50),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            TextButton(onPressed: () => Navigator.pop(context), child: Text('Cancel', style: GoogleFonts.outfit(color: Colors.white70))),
          ],
        ),
      ),
    );
  }
}

String _statusText(String status) => switch (status) {
      'approved' => 'Night out approved',
      'rejected' => 'Night out declined',
      _ => 'Night out waiting for approval',
    };

/// The rest window: how long the driver has been resting, when it began, when
/// a new day is allowed and how long is left until then. Pops true when the
/// driver chooses to end the night out and start the new day.
Future<bool> showNightRestScreen(BuildContext context) async =>
    await Navigator.of(context).push<bool>(MaterialPageRoute(fullscreenDialog: true, builder: (_) => const _NightRestScreen())) ?? false;

class _NightRestScreen extends ConsumerStatefulWidget {
  const _NightRestScreen();

  @override
  ConsumerState<_NightRestScreen> createState() => _NightRestScreenState();
}

class _NightRestScreenState extends ConsumerState<_NightRestScreen> with _RestClock {
  Widget _fact(String label, String value) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(
          children: [
            Text(label, style: GoogleFonts.outfit(fontSize: 13, color: Colors.white70)),
            const SizedBox(width: 12),
            Expanded(child: Text(value, textAlign: TextAlign.right, style: GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.w800, color: Colors.white))),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    final loaded = ref.watch(nightRestProvider);
    final rest = loaded.asData?.value;
    final running = rest?.isRunning ?? true;
    final now = DateTime.now();
    return Scaffold(
      backgroundColor: const Color(0xFF070B1F),
      body: _NightPanel(
        padding: EdgeInsets.zero,
        radius: BorderRadius.zero,
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: rest == null
                ? Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Center(child: loaded.isLoading ? const CircularProgressIndicator(color: Colors.white) : const _Moon(size: 54)),
                      const SizedBox(height: 16),
                      if (!loaded.isLoading) Text('Your rest could not be loaded. Check your signal.', textAlign: TextAlign.center, style: GoogleFonts.outfit(color: Colors.white70)),
                      TextButton(onPressed: () => Navigator.pop(context, false), child: Text('Back', style: GoogleFonts.outfit(color: Colors.white))),
                    ],
                  )
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        child: Center(
                          child: SingleChildScrollView(
                            child: Column(
                              children: [
                                Text('NIGHT OUT  ·  PAID TIME PAUSED', style: GoogleFonts.outfit(fontWeight: FontWeight.w800, fontSize: 12, letterSpacing: 1.5, color: Colors.white70)),
                                const SizedBox(height: 18),
                                SizedBox(
                                  width: 240,
                                  height: 240,
                                  child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      SizedBox.expand(child: CircularProgressIndicator(value: _progress(rest), strokeWidth: 9, color: running ? const Color(0xFFCC0000) : const Color(0xFF22C55E), backgroundColor: Colors.white24)),
                                      Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          running ? const _Moon(size: 34) : const Icon(Icons.wb_sunny_rounded, color: Colors.amber, size: 34),
                                          Text(_clock(now.difference(rest.startedAt)), style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 36, color: Colors.white, fontFeatures: const [FontFeature.tabularFigures()])),
                                          Text('rest so far', style: GoogleFonts.outfit(fontSize: 12, color: Colors.white60)),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 18),
                                Text(running ? '${_clock(rest.until.difference(now))} left' : 'You can start your new day', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: running ? 30 : 20, color: Colors.white, fontFeatures: const [FontFeature.tabularFigures()])),
                                Text(running ? 'until you can start a new day' : 'Your rest keeps counting until you end it', style: GoogleFonts.outfit(fontSize: 13, color: Colors.white70)),
                                const SizedBox(height: 16),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                                  decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(14)),
                                  child: Column(
                                    children: [
                                      _fact('Rest started', _when(rest.startedAt)),
                                      _fact('New day allowed from', _when(rest.until)),
                                      _fact('Rest chosen', _hours(rest.length.inMinutes / 60)),
                                      if (!running) _fact('Over your rest by', _clock(now.difference(rest.until))),
                                      _fact('Office', _statusText(rest.status)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      ElevatedButton.icon(
                        onPressed: () => Navigator.pop(context, true),
                        icon: const Icon(Icons.play_arrow_rounded),
                        label: Text('END NIGHT OUT & START NEW DAY', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, letterSpacing: 0.5)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: running ? Colors.white24 : const Color(0xFFCC0000),
                          foregroundColor: Colors.white,
                          minimumSize: const Size(double.infinity, 52),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                      TextButton(onPressed: () => Navigator.pop(context, false), child: Text('Keep resting', style: GoogleFonts.outfit(color: Colors.white70))),
                    ],
                  ),
          ),
        ),
      ),
    );
  }
}

double _progress(NightRest rest) =>
    rest.isRunning ? (1 - rest.until.difference(DateTime.now()).inSeconds / math.max(1, rest.length.inSeconds)).clamp(0.0, 1.0) : 1.0;

/// Redraws every second and, once a minute, picks up the office's answer.
mixin _RestClock<T extends ConsumerStatefulWidget> on ConsumerState<T> {
  Timer? _tick;
  int _seconds = 0;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (++_seconds % 60 == 0) ref.invalidate(nightRestProvider);
      setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }
}

/// The short form on the home screen between shifts; tapping it opens the
/// rest window.
class NightRestCard extends ConsumerStatefulWidget {
  final VoidCallback onOpen;
  const NightRestCard({super.key, required this.onOpen});

  @override
  ConsumerState<NightRestCard> createState() => _NightRestCardState();
}

class _NightRestCardState extends ConsumerState<NightRestCard> with _RestClock {
  @override
  Widget build(BuildContext context) {
    final rest = ref.watch(nightRestProvider).asData?.value;
    if (rest == null) return const SizedBox.shrink();
    final now = DateTime.now();
    final running = rest.isRunning;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: GestureDetector(
        onTap: widget.onOpen,
        child: _NightPanel(
          padding: const EdgeInsets.all(12),
          radius: BorderRadius.circular(16),
          child: Row(
            children: [
              SizedBox(
                width: 54,
                height: 54,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    SizedBox.expand(child: CircularProgressIndicator(value: _progress(rest), strokeWidth: 4, color: running ? const Color(0xFFCC0000) : const Color(0xFF22C55E), backgroundColor: Colors.white24)),
                    running ? const _Moon(size: 26) : const Icon(Icons.wb_sunny_rounded, color: Colors.amber, size: 26),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('REST ${_clock(now.difference(rest.startedAt))}', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 22, color: Colors.white, fontFeatures: const [FontFeature.tabularFigures()])),
                    Text(running ? '${_clock(rest.until.difference(now))} left  ·  new day from ${_when(rest.until)}' : 'New day allowed since ${_when(rest.until)}', style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 11.5, color: Colors.white)),
                    Text('Started ${_when(rest.startedAt)}  ·  ${_statusText(rest.status)}', style: GoogleFonts.outfit(fontSize: 11, color: Colors.white60)),
                  ],
                ),
              ),
              const Icon(Icons.open_in_full_rounded, color: Colors.white60, size: 18),
            ],
          ),
        ),
      ),
    );
  }
}

/// A dark night sky with slowly twinkling stars behind its child.
class _NightPanel extends StatefulWidget {
  final Widget child;
  final EdgeInsets padding;
  final BorderRadius radius;
  const _NightPanel({required this.child, required this.padding, required this.radius});

  @override
  State<_NightPanel> createState() => _NightPanelState();
}

class _NightPanelState extends State<_NightPanel> with SingleTickerProviderStateMixin {
  late final AnimationController _sky = AnimationController(vsync: this, duration: const Duration(seconds: 4))..repeat();

  @override
  void dispose() {
    _sky.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: widget.radius,
        child: DecoratedBox(
          decoration: const BoxDecoration(
            gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF070B1F), Color(0xFF1B2552)]),
          ),
          child: CustomPaint(
            painter: _Stars(_sky),
            child: Padding(padding: widget.padding, child: widget.child),
          ),
        ),
      );
}

class _Stars extends CustomPainter {
  final Animation<double> t;
  _Stars(this.t) : super(repaint: t);

  @override
  void paint(Canvas canvas, Size size) {
    final random = math.Random(7);
    final paint = Paint();
    for (var i = 0; i < 40; i++) {
      final at = Offset(random.nextDouble() * size.width, random.nextDouble() * size.height);
      final phase = random.nextDouble() * 2 * math.pi;
      final glow = 0.15 + 0.55 * (0.5 + 0.5 * math.sin(t.value * 2 * math.pi + phase));
      paint.color = Colors.white.withValues(alpha: glow);
      canvas.drawCircle(at, 0.6 + random.nextDouble(), paint);
    }
  }

  @override
  bool shouldRepaint(_Stars old) => false;
}

/// A moon that gently rocks.
class _Moon extends StatefulWidget {
  final double size;
  const _Moon({required this.size});

  @override
  State<_Moon> createState() => _MoonState();
}

class _MoonState extends State<_Moon> with SingleTickerProviderStateMixin {
  late final AnimationController _rock = AnimationController(vsync: this, duration: const Duration(seconds: 3))..repeat(reverse: true);

  @override
  void dispose() {
    _rock.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => RotationTransition(
        turns: Tween(begin: -0.04, end: 0.04).animate(CurvedAnimation(parent: _rock, curve: Curves.easeInOut)),
        child: Icon(Icons.bedtime_rounded, size: widget.size, color: const Color(0xFFFFE9A8)),
      );
}
