import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'assigned_load_banner.dart';
import 'dispatch_load.dart';
import 'dispatch_provider.dart';

const _red = Color(0xFFCC0000);

/// Every load the office has attached to this driver that is not finished:
/// the ones waiting to be accepted and the one being run. A driver can open
/// this at any time and check, instead of waiting for a notification to
/// arrive. It follows the realtime feed, and pulling down (or the refresh
/// button) asks the server again.
class MyLoadsScreen extends ConsumerStatefulWidget {
  const MyLoadsScreen({super.key});

  @override
  ConsumerState<MyLoadsScreen> createState() => _MyLoadsScreenState();
}

class _MyLoadsScreenState extends ConsumerState<MyLoadsScreen> {
  bool _checking = false;
  DateTime? _checkedAt;

  @override
  void initState() {
    super.initState();
    // Always ask the server when the screen opens, so a load assigned a moment
    // ago is there even if the live feed missed it.
    WidgetsBinding.instance.addPostFrameCallback((_) => _check());
  }

  Future<void> _check() async {
    if (_checking) return;
    setState(() => _checking = true);
    await ref.read(dispatchProvider.notifier).refresh();
    if (mounted) {
      setState(() {
        _checking = false;
        _checkedAt = DateTime.now();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = ref.watch(dispatchProvider);
    final waiting = s.assigned;
    final running = s.inProgress;
    final nothing = waiting.isEmpty && running.isEmpty;

    return Scaffold(
      backgroundColor: const Color(0xFFF7F7F7),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: const Color(0xFF111111),
        title: const Text('My loads', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
        actions: [
          IconButton(
            tooltip: 'Check for new loads',
            onPressed: _checking ? null : _check,
            icon: _checking
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: _red))
                : const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: RefreshIndicator(
        color: _red,
        onRefresh: _check,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 24),
          children: [
            if (s.offline)
              Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(color: const Color(0xFFFFF4E5), borderRadius: BorderRadius.circular(8)),
                child: const Row(children: [
                  Icon(Icons.cloud_off, size: 14, color: Color(0xFF8A5A00)),
                  SizedBox(width: 8),
                  Expanded(child: Text('No signal — showing the loads last saved on this device.', style: TextStyle(fontSize: 12, color: Color(0xFF8A5A00), fontWeight: FontWeight.w600))),
                ]),
              ),
            if (nothing)
              Padding(
                padding: const EdgeInsets.fromLTRB(24, 56, 24, 24),
                child: Column(
                  children: [
                    const Icon(Icons.inventory_2_outlined, size: 34, color: Color(0xFFBBBBBB)),
                    const SizedBox(height: 12),
                    const Text('No loads attached to you', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Color(0xFF333333))),
                    const SizedBox(height: 6),
                    const Text(
                      'When the office assigns you a load it appears here straight away. Pull down to check again.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12.5, color: Colors.black54, height: 1.4),
                    ),
                  ],
                ),
              ),
            if (waiting.isNotEmpty) ...[
              _SectionTitle('WAITING FOR YOU', waiting.length, highlight: true),
              for (final l in waiting) _LoadCard(load: l, onOpen: () => showDispatchLoadSheet(context, ref, l)),
            ],
            if (running.isNotEmpty) ...[
              _SectionTitle('IN PROGRESS', running.length),
              for (final l in running) _LoadCard(load: l, onOpen: () => showDispatchLoadSheet(context, ref, l)),
            ],
            if (_checkedAt != null)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Center(
                  child: Text('Checked at ${DateFormat('HH:mm').format(_checkedAt!)}', style: const TextStyle(fontSize: 11, color: Color(0xFF999999), fontWeight: FontWeight.w600)),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  final String text;
  final int count;
  final bool highlight;
  const _SectionTitle(this.text, this.count, {this.highlight = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
      child: Row(
        children: [
          Text(text, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.6, color: highlight ? _red : const Color(0xFF666666))),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1),
            decoration: BoxDecoration(color: highlight ? _red : const Color(0xFFDDDDDD), borderRadius: BorderRadius.circular(10)),
            child: Text('$count', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: highlight ? Colors.white : const Color(0xFF444444))),
          ),
        ],
      ),
    );
  }
}

class _LoadCard extends StatelessWidget {
  final DispatchLoad load;
  final VoidCallback onOpen;
  const _LoadCard({required this.load, required this.onOpen});

  static const _tab = [FontFeature.tabularFigures()];

  @override
  Widget build(BuildContext context) {
    final isNew = load.status == 'assigned';
    final fmt = DateFormat('EEE d MMM, HH:mm');
    Widget kv(String k, String v) => Padding(
          padding: const EdgeInsets.only(top: 3),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(width: 74, child: Text(k, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF888888)))),
              Expanded(child: Text(v, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Color(0xFF222222), fontFeatures: _tab))),
            ],
          ),
        );

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: onOpen,
        child: Container(
          margin: EdgeInsets.zero,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: isNew ? _red : const Color(0xFFE0E0E0), width: isNew ? 1.5 : 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(child: Text(load.vrid, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, fontFeatures: _tab))),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: isNew ? _red : const Color(0xFF111111), borderRadius: BorderRadius.circular(6)),
                    child: Text(isNew ? 'NEW' : 'IN PROGRESS', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.4, color: Colors.white)),
                  ),
                ],
              ),
              kv('Pickup', load.origin ?? '—'),
              kv('Dropoff', load.destination ?? '—'),
              kv('Cut-off', load.bookingCutoffAt == null ? '—' : fmt.format(load.bookingCutoffAt!)),
              kv('Trailer', load.trailerNumber ?? '—'),
              kv('Assigned', fmt.format(load.createdAt)),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  Text(isNew ? 'Review & accept' : 'Open', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: _red)),
                  const Icon(Icons.chevron_right_rounded, size: 18, color: _red),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
