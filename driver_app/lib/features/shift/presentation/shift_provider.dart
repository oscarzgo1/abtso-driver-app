import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart' show WidgetsBinding, AppLifecycleState;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart' as latlong;
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/network/supabase_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/services/gps_policy.dart';
import '../../../core/services/notification_service.dart';
import '../../../core/services/tracking_guard.dart';
import '../../../core/utils/role_helper.dart';
import 'package:tracelet/tracelet.dart' as tl;
import '../../../core/utils/geofence_helper.dart';
import '../data/depot_model.dart';
import '../data/shift_model.dart';
import 'night_out.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show PostgrestException;
import '../../auth/presentation/auth_provider.dart';
import '../../../core/network/entitlements_provider.dart';

/// A clock-in/clock-out tap made while offline, held locally until it can be
/// sent to the server. Carries only what was actually captured on-device at
/// the moment of the tap (real GPS + real timestamp) — never a fabricated
/// shift id, pay figure, or duration, since those only exist once the server
/// has accepted the action.
class PendingShiftAction {
  final String type; // 'clock_in' or 'clock_out'
  final String? shiftId; // required for clock_out, absent for clock_in
  final double latitude;
  final double longitude;
  final DateTime timestamp;

  const PendingShiftAction({
    required this.type,
    this.shiftId,
    required this.latitude,
    required this.longitude,
    required this.timestamp,
  });

  Map<String, dynamic> toJson() => {
        'type': type,
        'shift_id': shiftId,
        'latitude': latitude,
        'longitude': longitude,
        'timestamp': timestamp.toIso8601String(),
      };

  factory PendingShiftAction.fromJson(Map<String, dynamic> json) => PendingShiftAction(
        type: json['type'] as String,
        shiftId: json['shift_id'] as String?,
        latitude: (json['latitude'] as num).toDouble(),
        longitude: (json['longitude'] as num).toDouble(),
        timestamp: DateTime.parse(json['timestamp'] as String),
      );
}

const Object _unset = Object();

class ShiftState {
  final List<Depot> depots;
  final bool isLoading;
  final Position? currentPosition;
  final bool isNearDepot;
  final Depot? nearestDepot;
  final double? distanceToNearestDepot;
  final DriverShift? activeShift;
  final DriverShift? lastCompletedShift;
  final String? errorMessage;
  final bool isPlaybackRunning;
  final PendingShiftAction? pendingAction;

  /// The active shift's attached load (migration 035/059) — read through
  /// the attach-load Edge Function, never shift_revenue directly.
  final String? loadReference;
  final DateTime? loadDeliveredAt;
  /// The load awaiting delivery (migration 063: a shift can carry several).
  final String? currentLoadId;
  /// Loads attached to this shift so far.
  final int loadCount;
  /// Org setting: stationary minutes before the load reminder fires.
  final int loadReminderMinutes;
  /// Walk-around check types fully submitted for the active shift.
  final Set<String> completedWalkarounds;
  /// False until the server has said which checks this shift already has,
  /// so a slow or offline start never demands a check that was done.
  final bool walkaroundsKnown;

  const ShiftState({
    this.depots = const [],
    this.isLoading = false,
    this.currentPosition,
    this.isNearDepot = false,
    this.nearestDepot,
    this.distanceToNearestDepot,
    this.activeShift,
    this.lastCompletedShift,
    this.errorMessage,
    this.isPlaybackRunning = false,
    this.pendingAction,
    this.loadReference,
    this.loadDeliveredAt,
    this.currentLoadId,
    this.loadCount = 0,
    this.loadReminderMinutes = 30,
    this.completedWalkarounds = const {},
    this.walkaroundsKnown = false,
  });

  ShiftState copyWith({
    List<Depot>? depots,
    bool? isLoading,
    Position? currentPosition,
    bool? isNearDepot,
    Depot? nearestDepot,
    double? distanceToNearestDepot,
    DriverShift? activeShift,
    bool clearActiveShift = false,
    DriverShift? lastCompletedShift,
    bool clearLastCompletedShift = false,
    String? errorMessage,
    bool clearErrorMessage = false,
    bool? isPlaybackRunning,
    PendingShiftAction? pendingAction,
    bool clearPendingAction = false,
    Object? loadReference = _unset,
    Object? loadDeliveredAt = _unset,
    Object? currentLoadId = _unset,
    int? loadCount,
    int? loadReminderMinutes,
    Set<String>? completedWalkarounds,
    bool? walkaroundsKnown,
  }) {
    // A shift's load and checklist never outlive the shift itself.
    final resetShiftExtras = clearActiveShift ||
        (activeShift != null && this.activeShift != null && activeShift.id != this.activeShift!.id);
    return ShiftState(
      depots: depots ?? this.depots,
      isLoading: isLoading ?? this.isLoading,
      currentPosition: currentPosition ?? this.currentPosition,
      isNearDepot: isNearDepot ?? this.isNearDepot,
      nearestDepot: nearestDepot ?? this.nearestDepot,
      distanceToNearestDepot: distanceToNearestDepot ?? this.distanceToNearestDepot,
      activeShift: clearActiveShift ? null : (activeShift ?? this.activeShift),
      lastCompletedShift: clearLastCompletedShift ? null : (lastCompletedShift ?? this.lastCompletedShift),
      errorMessage: clearErrorMessage ? null : (errorMessage ?? this.errorMessage),
      isPlaybackRunning: isPlaybackRunning ?? this.isPlaybackRunning,
      pendingAction: clearPendingAction ? null : (pendingAction ?? this.pendingAction),
      loadReference: resetShiftExtras ? null : (identical(loadReference, _unset) ? this.loadReference : loadReference as String?),
      loadDeliveredAt: resetShiftExtras ? null : (identical(loadDeliveredAt, _unset) ? this.loadDeliveredAt : loadDeliveredAt as DateTime?),
      currentLoadId: resetShiftExtras ? null : (identical(currentLoadId, _unset) ? this.currentLoadId : currentLoadId as String?),
      loadCount: resetShiftExtras ? 0 : (loadCount ?? this.loadCount),
      loadReminderMinutes: loadReminderMinutes ?? this.loadReminderMinutes,
      completedWalkarounds: resetShiftExtras ? const {} : (completedWalkarounds ?? this.completedWalkarounds),
      walkaroundsKnown: resetShiftExtras ? false : (walkaroundsKnown ?? this.walkaroundsKnown),
    );
  }
}

class ShiftNotifier extends StateNotifier<ShiftState> {
  final Ref _ref;

  ShiftNotifier(this._ref) : super(const ShiftState()) {
    _init();
    
    // Automatically reset state and subscriptions when driver logs out
    _ref.listen<AuthState>(authProvider, (previous, next) {
      if (next.status == AuthStatus.initial) {
        reset();
      }
    });
  }




  
  

  Future<void> _init() async {
    await _loadOfflineQueue();
    await _loadPendingAction();
    await fetchDepots();
    await loadActiveShift();

    final driverId = SupabaseService.currentDriverId;
    if (driverId != null) {
      startRealtimeShiftListener(driverId);
    }

    // Start listening to live location updates
    startRealtimeLocationListener();
  }

  StreamSubscription<Position>? _positionSubscription;
  StreamSubscription<tl.Location>? _traceletSubscription;
  StreamSubscription<tl.HeartbeatEvent>? _heartbeatSubscription;
  DateTime? _lastUploadTime;
  /// Time of the GPS fix last uploaded, so the same fix is never sent twice.
  DateTime? _lastUploadedFixAt;
  
  // Filter to reject stale active shift stream updates on successful completion
  String? _lastCompletedShiftId;
  List<Map<String, dynamic>> _offlineQueue = [];
  Timer? _pendingActionRetryTimer;
  bool _isFlushingPendingAction = false;

  // Stationary load reminder — one reminder per stop; moving resets it.
  static const double _stationaryRadiusM = 150;
  static const double _movingSpeedMps = 2.5; // ~5.6 mph
  Position? _stopAnchor;
  DateTime? _stoppedSince;
  bool _remindedThisStop = false;

  // Simulation Route Playback attributes
  Timer? _playbackTimer;
  int _playbackIndex = 0;
  bool _playbackForward = true;

  // Intermediate GPS coordinates on HGV route between depots
  static const List<latlong.LatLng> routeWaypoints = [
    latlong.LatLng(53.481798, -1.086552), // Rossington Depot Base A
    latlong.LatLng(53.4920, -1.0810),
    latlong.LatLng(53.5020, -1.0750),
    latlong.LatLng(53.5120, -1.0710),
    latlong.LatLng(53.5220, -1.0730),
    latlong.LatLng(53.5320, -1.0770),
    latlong.LatLng(53.5420, -1.0840),
    latlong.LatLng(53.550248, -1.091061), // Wheatley Depot Base B
  ];

  /// Load initial data: depots, active shift, and start real-time updates
  Future<void> initialize() async {
    state = state.copyWith(isLoading: true, clearErrorMessage: true);
    try {
      await _loadOfflineQueue();
      await _loadPendingAction();
      await fetchDepots();
      await loadActiveShift();

      final driverId = SupabaseService.currentDriverId;
      if (driverId != null) {
        startRealtimeShiftListener(driverId);
      }

      // Start real-time position tracking immediately (clocked in or out)
      await startRealtimeLocationListener();
    } catch (e) {
      state = state.copyWith(errorMessage: 'Failed to initialize shift manager');
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> _startBackgroundTrackingService(String driverId, String shiftId) async {
    _positionSubscription?.cancel();
    _positionSubscription = null;

    if (kIsWeb) return;

    // Same config as app start (see LocationService.trackingConfig).
    await tl.Tracelet.ready(LocationService.trackingConfig);

    // Heartbeat: upload the latest known position even if the phone is still
    // and no new GPS fix arrived (the gap that showed as "no signal").
    _heartbeatSubscription?.cancel();
    _heartbeatSubscription = tl.Tracelet.onHeartbeat((tl.HeartbeatEvent e) {
      final c = e.location.coords;
      _maybeUploadPing(
        Position(
          latitude: c.latitude,
          longitude: c.longitude,
          timestamp: DateTime.tryParse(e.location.timestamp) ?? DateTime.now(),
          accuracy: c.accuracy,
          altitude: c.altitude,
          altitudeAccuracy: c.altitudeAccuracy,
          heading: c.heading,
          headingAccuracy: c.headingAccuracy,
          speed: c.speed,
          speedAccuracy: c.speedAccuracy,
        ),
        forceUpload: true,
      ).then((_) => _notifyIdleInBackground());
    });

    _traceletSubscription?.cancel();
    _traceletSubscription = tl.Tracelet.onLocation((tl.Location location) {
      final position = Position(
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: DateTime.tryParse(location.timestamp) ?? DateTime.now(),
        accuracy: location.coords.accuracy,
        altitude: location.coords.altitude,
        altitudeAccuracy: location.coords.altitudeAccuracy,
        heading: location.coords.heading,
        headingAccuracy: location.coords.headingAccuracy,
        speed: location.coords.speed,
        speedAccuracy: location.coords.speedAccuracy,
        isMocked: location.isMock,
      );
      _handleNewPosition(position);
    });

    await tl.Tracelet.start();
    // start() is a no-op when tracking is already running (e.g. resumed at
    // launch), so it can't be relied on to leave the stationary state: force
    // "moving" so GPS stays on and iOS keeps the app alive in the background.
    try {
      await tl.Tracelet.changePace(true);
    } catch (e) {
      debugPrint('Tracelet.changePace failed: $e');
    }
  }

  /// Switches native tracking off when there is no shift but it is still
  /// running — e.g. the office ended the shift while the app was closed and
  /// launching resumed the old session. Otherwise GPS (and the blue location
  /// indicator) would stay on after the shift.
  Future<void> _stopOrphanedTracking() async {
    if (kIsWeb) return;
    try {
      if (!(await tl.Tracelet.getState()).enabled) return;
      _traceletSubscription?.cancel();
      _traceletSubscription = null;
      _heartbeatSubscription?.cancel();
      _heartbeatSubscription = null;
      await tl.Tracelet.stop();
    } catch (e) {
      debugPrint('Stopping leftover tracking failed: $e');
    }
  }

  Future<void> _stopBackgroundTrackingService() async {
    _traceletSubscription?.cancel();
    _traceletSubscription = null;
    _heartbeatSubscription?.cancel();
    _heartbeatSubscription = null;

    if (!kIsWeb) {
      await tl.Tracelet.stop();
    }

    await startRealtimeLocationListener();
  }

  /// Listen to GPS changes in real-time. Updates the map and proximity instantly.
  Future<void> startRealtimeLocationListener() async {
    _positionSubscription?.cancel();
    _traceletSubscription?.cancel();
    _traceletSubscription = null;
    _heartbeatSubscription?.cancel();
    _heartbeatSubscription = null;

    final hasPermission = await LocationService.handlePermission();
    if (!hasPermission) {
      state = state.copyWith(
        errorMessage: 'Location permission denied. Please allow GPS access.',
      );
      return;
    }

    final driverId = SupabaseService.currentDriverId;
    if (state.activeShift != null && driverId != null) {
      if (!kIsWeb) {
        await _startBackgroundTrackingService(driverId, state.activeShift!.id);
        return; // Only return early on mobile where Tracelet handles it.
      }
    }

    // Set up real-time updates
    _positionSubscription = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 0, // Force 0-meter filter to ensure continuous stationary updates
      ),
    ).listen(
      (Position position) {
        _handleNewPosition(position);
      },
      onError: (err) {
        state = state.copyWith(
          errorMessage: 'GPS Stream Error: Check your device settings.',
        );
      },
    );

    final initialPos = await Geolocator.getCurrentPosition();
    _handleNewPosition(initialPos);
  }

  Timer? _gpsPingTimer;

  /// While the app is in the background it cannot show a pop-up, so each
  /// heartbeat (every 3 minutes) checks whether the server has marked the
  /// driver idle and, if so, raises a notification, once per idle stretch.
  /// The open app shows its own pop-up instead.
  Future<void> _notifyIdleInBackground() async {
    if (kIsWeb) return;
    if (WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed) return;
    if (!gpsPolicy.idleNotifyDriver) return;
    final driverId = SupabaseService.currentDriverId;
    if (driverId == null) return;
    try {
      final events = await SupabaseService.fetchRecentGpsEvents();
      final prefs = await SharedPreferences.getInstance();
      final key = 'notified_gps_idle_$driverId';
      final done = (prefs.getStringList(key) ?? const <String>[]).toSet();
      for (final event in events.reversed) {
        if (event['kind']?.toString() != 'idle') continue;
        final id = gpsNoticeKey(event);
        if (done.contains(id)) continue;
        done.add(id);
        final text = gpsNoticeText(event);
        await NotificationService.showTrackingNotice(id: 1003 + done.length, title: text.title, body: text.body);
      }
      final keep = done.length > 30 ? done.toList().sublist(done.length - 30) : done.toList();
      await prefs.setStringList(key, keep);
    } catch (e) {
      debugPrint('idle background notice failed: $e');
    }
  }

  /// How often a position is uploaded while a shift is running. Was 2
  /// minutes; the client asked for 3 (Oct 2026) to ease battery and data.
  static const Duration _gpsUploadInterval = Duration(minutes: 3);

  /// The company's rule for what happens when tracking stops (loaded at
  /// clock-in / app start; the defaults until then).
  GpsPolicy gpsPolicy = GpsPolicy.fallback;

  /// Set by the home screen so clockIn() can show the "turn on Always
  /// location + battery" sheet. Returns true once everything is allowed.
  Future<bool> Function()? trackingPrompt;

  Future<void> refreshGpsPolicy() async {
    gpsPolicy = await SupabaseService.fetchGpsPolicy();
  }

  /// (Re)arms the "tracking stopped" notification [afterMinutes] ahead; see
  /// NotificationService.scheduleTrackingLostWarning. Cheap enough to call
  /// on every successful upload.
  void _armTrackingLostWarning() {
    if (kIsWeb || state.activeShift == null) return;
    final policy = gpsPolicy;
    if (!policy.notifyDriver || !policy.detectionEnabled) return;
    unawaited(NotificationService.scheduleTrackingLostWarning(
      after: Duration(minutes: policy.afterMinutes),
      title: 'Tachyo has stopped tracking you',
      body: policy.warningBody,
    ));
  }

  void _startGpsPingTimer() {
    _gpsPingTimer?.cancel();
    debugPrint('📡 Starting periodic 3-minute GPS Upload timer...');
    _armTrackingLostWarning();
    _gpsPingTimer = Timer.periodic(_gpsUploadInterval, (_) async {
      Position? pos = state.currentPosition;
      if (pos == null) {
        try {
          final p = await Geolocator.getCurrentPosition();
          pos = p;
          state = state.copyWith(currentPosition: p);
        } catch (_) {}
      }
      if (pos != null && state.activeShift != null) {
        debugPrint('⏰ Periodic 3-minute GPS Upload tick executing...');
        await _maybeUploadPing(pos, forceUpload: true);
      } else {
        debugPrint('⏰ GPS Ping tick skipped: pos=${pos != null}, activeShift=${state.activeShift?.id}');
      }
    });
  }

  void _stopGpsPingTimer() {
    _gpsPingTimer?.cancel();
    _gpsPingTimer = null;
    unawaited(NotificationService.cancelTrackingLostWarning());
  }

  /// Processes new location updates (calculates distance, updates UI, and manages upload)
  void _handleNewPosition(Position position, {bool forceUpload = false}) {
    // Anti-Spoofing: Block mock coordinates from third-party spoofing apps on mobile release builds only.
    // Allow mock locations in Web, Debug mode, or simulation route playback.
    if (position.isMocked && !kDebugMode && !kIsWeb && !state.isPlaybackRunning) {
      state = state.copyWith(
        currentPosition: position,
        isNearDepot: false,
        nearestDepot: null,
        distanceToNearestDepot: null,
        errorMessage: 'SECURITY WARNING: Spoofing detected! Action blocked.',
      );
      return;
    }
    // GPS Accuracy Guard: Discard very low-accuracy readings (error margin > 50m) to prevent extreme drift
    // Note: 50m threshold allows indoor use while still blocking GPS noise
    if (position.accuracy > 50.0) {
      state = state.copyWith(
        currentPosition: position,
        isNearDepot: false,
        nearestDepot: null,
        distanceToNearestDepot: null,
        errorMessage: 'GPS Signal weak (±${position.accuracy.toStringAsFixed(0)}m). Move to an open area to improve signal.',
      );
      return;
    }

    Depot? nearest;
    double? minDistance;
    // A depot whose radius actually contains the driver. With several depots
    // the closest one can have a small radius while a farther one (a big or
    // "anywhere" radius) still covers the driver, so "near" must look at every
    // depot, not just the closest.
    Depot? containing;
    double? containingDistance;

    if (state.depots.isNotEmpty) {
      double min = double.infinity;
      for (final depot in state.depots) {
        final dist = GeofenceHelper.calculateDistance(
          position.latitude,
          position.longitude,
          depot.latitude,
          depot.longitude,
        );
        if (dist < min) {
          min = dist;
          nearest = depot;
        }
        if (dist <= depot.geofenceRadiusM && (containingDistance == null || dist < containingDistance)) {
          containing = depot;
          containingDistance = dist;
        }
      }
      minDistance = min;
    }

    if (containing != null) {
      nearest = containing;
      minDistance = containingDistance;
    }
    final isNear = containing != null;

    state = state.copyWith(
      currentPosition: position,
      nearestDepot: nearest,
      distanceToNearestDepot: minDistance,
      isNearDepot: isNear,
      clearErrorMessage: true,
    );

    // If clocked in, check if we need to upload the ping to Supabase (limit to every 3 minutes)
    if (state.activeShift != null) {
      _checkLoadReminder(position);
      _maybeUploadPing(position, forceUpload: forceUpload);
    }
  }

  Future<void> _loadOfflineQueue() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final dataStr = prefs.getString('offline_gps_queue');
      if (dataStr != null) {
        final decoded = jsonDecode(dataStr) as List<dynamic>;
        _offlineQueue = decoded.map((item) => Map<String, dynamic>.from(item)).toList();
        debugPrint('Loaded ${_offlineQueue.length} offline cached GPS coordinates.');
      }
    } catch (e) {
      debugPrint('Error loading offline queue: $e');
    }
  }

  Future<void> _saveOfflineQueue() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('offline_gps_queue', jsonEncode(_offlineQueue));
    } catch (e) {
      debugPrint('Error saving offline queue: $e');
    }
  }

  Future<void> _syncOfflineQueue() async {
    if (_offlineQueue.isEmpty) return;
    final toSync = List<Map<String, dynamic>>.from(_offlineQueue);
    _offlineQueue.clear();
    await _saveOfflineQueue();

    debugPrint('Synchronizing ${toSync.length} offline cached coordinates...');
    
    List<Map<String, dynamic>> failed = [];
    for (final payload in toSync) {
      try {
        await SupabaseService.client.from('gps_locations').insert(payload);
      } catch (e) {
        debugPrint('Failed to sync coordinate: $e');
        failed.add(payload);
      }
    }

    if (failed.isNotEmpty) {
      _offlineQueue.addAll(failed);
      await _saveOfflineQueue();
      debugPrint('Re-cached ${failed.length} failed coordinates.');
    } else {
      debugPrint('Offline telemetry cache fully synchronized.');
    }
  }

  Future<void> _loadPendingAction() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final dataStr = prefs.getString('pending_shift_action');
      if (dataStr != null) {
        final action = PendingShiftAction.fromJson(jsonDecode(dataStr) as Map<String, dynamic>);
        state = state.copyWith(pendingAction: action);
        debugPrint('Restored offline ${action.type} awaiting sync (captured ${action.timestamp}).');
        _startPendingActionRetryTimer();
      }
    } catch (e) {
      debugPrint('Error loading pending shift action: $e');
    }
  }

  Future<void> _savePendingAction(PendingShiftAction? action) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (action == null) {
        await prefs.remove('pending_shift_action');
      } else {
        await prefs.setString('pending_shift_action', jsonEncode(action.toJson()));
      }
    } catch (e) {
      debugPrint('Error saving pending shift action: $e');
    }
  }

  void _startPendingActionRetryTimer() {
    _pendingActionRetryTimer?.cancel();
    _pendingActionRetryTimer = Timer.periodic(const Duration(seconds: 30), (_) => _flushPendingAction());
  }

  void _stopPendingActionRetryTimer() {
    _pendingActionRetryTimer?.cancel();
    _pendingActionRetryTimer = null;
  }

  /// Queues a clock-in/out tap that couldn't reach the server, so a driver
  /// out of signal isn't blocked from recording it. Only the GPS/timestamp
  /// captured at the moment of the tap is kept — no shift id, duration, or
  /// pay is invented, since those don't exist until the server accepts it.
  Future<void> _queuePendingAction(PendingShiftAction action) async {
    state = state.copyWith(pendingAction: action, clearErrorMessage: true);
    await _savePendingAction(action);
    _startPendingActionRetryTimer();
    debugPrint('Queued offline ${action.type} for later sync.');
  }

  /// Retries a queued clock-in/out against the server. Safe to call
  /// speculatively (periodic timer, app resume, after a successful GPS
  /// upload) — it's a no-op if there's nothing pending or another attempt
  /// is already in flight, and it re-throws nothing: a failed attempt just
  /// leaves the action queued for the next retry.
  Future<void> _flushPendingAction() async {
    final pending = state.pendingAction;
    if (pending == null || SupabaseService.isMockMode || _isFlushingPendingAction) return;
    _isFlushingPendingAction = true;

    try {
      if (pending.type == 'clock_in') {
        Map<String, dynamic> result;
        try {
          final response = await SupabaseService.client.rpc('start_shift', params: {
            'p_latitude': pending.latitude,
            'p_longitude': pending.longitude,
          });
          result = response as Map<String, dynamic>;
        } catch (_) {
          result = {'success': false, 'error': 'RPC error'};
        }

        if (result['success'] != true) {
          final driverId = SupabaseService.currentDriverId;
          if (driverId == null) return; // Not logged in — retry once a session exists again.
          await SupabaseService.client.from('shifts').insert({
            'driver_id': driverId,
            'start_time': pending.timestamp.toUtc().toIso8601String(),
            'start_lat': pending.latitude,
            'start_lng': pending.longitude,
            'status': 'active',
          });
        }

        state = state.copyWith(clearPendingAction: true);
        await _savePendingAction(null);
        _stopPendingActionRetryTimer();
        debugPrint('✅ Offline clock-in synced successfully.');
        await loadActiveShift();
      } else if (pending.type == 'clock_out') {
        if (pending.shiftId == null) {
          // Nothing was ever confirmed server-side to close out — drop it.
          state = state.copyWith(clearPendingAction: true);
          await _savePendingAction(null);
          _stopPendingActionRetryTimer();
          return;
        }

        Map<String, dynamic> result;
        try {
          final response = await SupabaseService.client.rpc('end_shift', params: {
            'p_shift_id': pending.shiftId,
            'p_latitude': pending.latitude,
            'p_longitude': pending.longitude,
          });
          result = response as Map<String, dynamic>;
        } catch (_) {
          result = {'success': false, 'error': 'RPC error'};
        }

        if (result['success'] != true) {
          await SupabaseService.client.from('shifts').update({
            'end_time': pending.timestamp.toUtc().toIso8601String(),
            'end_lat': pending.latitude,
            'end_lng': pending.longitude,
            'status': 'completed',
          }).eq('id', pending.shiftId!);
        }

        state = state.copyWith(clearPendingAction: true);
        await _savePendingAction(null);
        _stopPendingActionRetryTimer();
        debugPrint('✅ Offline clock-out synced successfully.');
        await _stopBackgroundTrackingService();
        _stopGpsPingTimer();
        await loadActiveShift();
      }
    } catch (e) {
      debugPrint('Pending shift action still cannot reach the server, will retry: $e');
    } finally {
      _isFlushingPendingAction = false;
    }
  }

  /// Handles upload of background coordinates every 3 minutes
  Future<void> _maybeUploadPing(Position position, {bool forceUpload = false}) async {
    try {
      final now = DateTime.now();
      final isPlayback = state.isPlaybackRunning;

      final bool shouldUpload;
      if (forceUpload || kDebugMode || isPlayback) {
        shouldUpload = true;
      } else {
        shouldUpload = _lastUploadTime == null || now.difference(_lastUploadTime!) >= _gpsUploadInterval;
      }

      // The ping carries the time of the GPS fix, not "now": if the phone has
      // lost its GPS (location switched off, no fix) the last position is old
      // and the admin panel must see it as old (No GPS), not as fresh. The same
      // fix is never uploaded twice.
      final fixAt = position.timestamp;
      if (shouldUpload && !isPlayback && _lastUploadedFixAt != null && !fixAt.isAfter(_lastUploadedFixAt!)) {
        debugPrint('GPS upload skipped: no new fix since $_lastUploadedFixAt');
        return;
      }

      if (shouldUpload) {
        if (!isPlayback) {
          _lastUploadTime = now;
          _lastUploadedFixAt = fixAt;
        }
        final driverId = SupabaseService.currentDriverId;
        final shiftId = state.activeShift?.id;
   
        if (driverId == null || shiftId == null) {
          debugPrint('⚠️ GPS upload skipped: driverId=$driverId, shiftId=$shiftId');
          return;
        }
   
        final payload = {
          'driver_id': driverId,
          'shift_id': shiftId,
          'latitude': position.latitude,
          'longitude': position.longitude,
          'speed': position.speed < 0 ? 0.0 : position.speed,
          'accuracy': position.accuracy,
          'recorded_at': (isPlayback ? now : fixAt).toUtc().toIso8601String(),
        };

        debugPrint('🚀 Sending GPS payload to Supabase: $payload');
        try {
          await SupabaseService.client.from('gps_locations').insert(payload);
          debugPrint('✅ GPS telemetry uploaded successfully: (${position.latitude}, ${position.longitude}) for shift $shiftId');
          _armTrackingLostWarning();
          
          // Attempt to sync offline queue if we have cached pings
          if (_offlineQueue.isNotEmpty) {
            _syncOfflineQueue();
          }
          // A successful upload is proof connectivity is back — retry any
          // queued clock-out immediately rather than waiting on the timer.
          if (state.pendingAction != null) {
            _flushPendingAction();
          }
        } catch (e) {
          debugPrint('❌ GPS UPLOAD ERROR: $e');
          debugPrint('GPS Upload failed: $e. Caching coordinate offline.');
          _offlineQueue.add(payload);
          _saveOfflineQueue();
        }
      }
    } catch (outerErr) {
      debugPrint('Safety guard caught exception in _maybeUploadPing: $outerErr');
    }
  }

  /// Fetch depots from database
  Future<void> fetchDepots() async {
    try {
      List<dynamic> response;
      if (SupabaseService.isMockMode) {
        response = await SupabaseService.fetchMockDepots();
      } else {
        response = await SupabaseService.client.from('depots').select();
      }
      
      final depotsList = response
          .map((data) => Depot.fromJson(data as Map<String, dynamic>))
          .toList();
      
      state = state.copyWith(depots: depotsList);
    } catch (e) {
      state = state.copyWith(errorMessage: 'Could not fetch depots from server');
    }
  }

  /// Check active shift for current authenticated driver
  Future<void> loadActiveShift() async {
    final driverId = SupabaseService.currentDriverId;
    if (driverId == null) return;

    try {
      Map<String, dynamic>? response;
      if (SupabaseService.isMockMode) {
        response = await SupabaseService.fetchMockActiveShift();
      } else {
        response = await SupabaseService.client
            .from('shifts')
            .select()
            .eq('driver_id', driverId)
            .or('status.eq.active,status.eq.in_progress,end_time.is.null')
            .order('start_time', ascending: false)
            .limit(1)
            .maybeSingle();
      }

      if (response != null && response['status'] != 'completed' && response['end_time'] == null) {
        final activeShift = DriverShift.fromJson(response);
        state = state.copyWith(activeShift: activeShift);
        unawaited(refreshShiftChecklist());
        unawaited(refreshGpsPolicy().then((_) => _armTrackingLostWarning()));
        await _startBackgroundTrackingService(driverId, activeShift.id);
        _startGpsPingTimer();

        // Also trigger immediate GPS upload for loaded active shift
        final pos = state.currentPosition;
        if (pos != null) {
          _maybeUploadPing(pos, forceUpload: true);
        } else {
          Geolocator.getCurrentPosition().then((p) {
            state = state.copyWith(currentPosition: p);
            _maybeUploadPing(p, forceUpload: true);
          }).catchError((_) {});
        }
      } else {
        state = state.copyWith(clearActiveShift: true);
        _stopGpsPingTimer();
        await _stopOrphanedTracking();
      }
    } catch (e) {
      state = state.copyWith(errorMessage: 'Could not load active shift state');
    }
  }

  /// Start a new shift (clock-in)
  Future<void> clockIn({String? vehicleId, String? trailerId, String? customTrailerNumber}) async {
    state = state.copyWith(isLoading: true, clearErrorMessage: true);
    NightRest.mock = null;
    unawaited(NotificationService.cancelRestOver().catchError((_) {}));

    final pos = state.currentPosition;
    if (pos == null) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Unable to clock in. GPS location is required.',
      );
      return;
    }

    // Live tracking only works if the phone lets Tachyo run in the
    // background — so clocking in needs "Always" location, GPS on and the
    // battery exemption. The sheet has a button straight to each setting.
    if (!kIsWeb) {
      final health = await TrackingGuard.check();
      if (!health.healthy) {
        final allowed = await (trackingPrompt?.call() ?? Future.value(false));
        if (!allowed) {
          state = state.copyWith(
            isLoading: false,
            errorMessage: 'To clock in, allow location "all the time" and unrestricted battery use for Tachyo.',
          );
          return;
        }
      }
    }
    await refreshGpsPolicy();

    try {
      Map<String, dynamic> result;
      if (SupabaseService.isMockMode) {
        result = await SupabaseService.mockStartShift(pos.latitude, pos.longitude);
      } else {
        try {
          final response = await SupabaseService.client.rpc(
            'start_shift',
            params: {
              'p_latitude': pos.latitude,
              'p_longitude': pos.longitude,
            },
          );
          result = response as Map<String, dynamic>;
        } catch (_) {
          result = {'success': false, 'error': 'RPC error'};
        }

        // Direct insert fallback if geofence was rejected by old SQL RPC
        if (result['success'] != true) {
          final driverId = SupabaseService.currentDriverId;
          if (driverId != null) {
            final nearestDepotId = state.nearestDepot?.id;
            final insertData = <String, dynamic>{
              'driver_id': driverId,
              'start_time': DateTime.now().toUtc().toIso8601String(),
              'start_lat': pos.latitude,
              'start_lng': pos.longitude,
              'status': 'active',
            };
            if (nearestDepotId != null) {
              insertData['depot_id'] = nearestDepotId;
            }
            final res = await SupabaseService.client
                .from('shifts')
                .insert(insertData)
                .select()
                .single();
            result = {'success': true, 'shift_id': res['id']};
          }
        }
      }

      if (result['success'] == true) {
        _lastCompletedShiftId = null;
        _stopAnchor = null;
        _stoppedSince = null;
        _remindedThisStop = false;
        if (_requiresFieldChecks) unawaited(NotificationService.requestPermission());
        await loadActiveShift();

        // Capture IDs immediately after loadActiveShift — do NOT rely on state later
        final driverId = SupabaseService.currentDriverId;
        final shiftId = state.activeShift?.id ?? result['shift_id'] as String?;

        if (driverId != null && shiftId != null) {
          // FIX SP-6: Direct insert at clock-in bypasses all state race conditions.
          // This guarantees at least one GPS record exists the moment the shift starts.
          if (!SupabaseService.isMockMode) {
            try {
              await SupabaseService.client.from('gps_locations').insert({
                'driver_id': driverId,
                'shift_id': shiftId,
                'latitude': pos.latitude,
                'longitude': pos.longitude,
                'speed': pos.speed < 0 ? 0.0 : pos.speed,
                'accuracy': pos.accuracy,
                'recorded_at': DateTime.now().toUtc().toIso8601String(),
              });
              debugPrint('✅ Clock-in GPS ping inserted directly: ($shiftId)');
            } catch (gpsErr) {
              debugPrint('⚠️ Clock-in GPS direct insert failed (will retry via ping timer): $gpsErr');
            }

            // Neither start_shift() nor the direct-insert fallback above
            // accepts a vehicle/trailer, so this is a second, best-effort
            // update — same reasoning as the GPS ping above: never let it
            // block a successful clock-in. The Profitability ledger's
            // "Assigned Unit" reads vehicle_id as its initial value; an
            // admin can still correct either later (migration 045/049
            // keep that override).
            final customTrailer = trailerId == null ? customTrailerNumber?.trim().toUpperCase() : null;
            final hasCustomTrailer = customTrailer != null && customTrailer.isNotEmpty;
            if (vehicleId != null || trailerId != null || hasCustomTrailer) {
              try {
                await SupabaseService.client.from('shifts').update({
                  if (vehicleId != null) 'vehicle_id': vehicleId,
                  if (trailerId != null) 'trailer_id': trailerId,
                  if (hasCustomTrailer) 'custom_trailer_number': customTrailer,
                }).eq('id', shiftId);
                final current = state.activeShift;
                if (current != null && current.id == shiftId) {
                  state = state.copyWith(
                    activeShift: current.copyWith(
                      vehicleId: vehicleId ?? current.vehicleId,
                      trailerId: trailerId ?? current.trailerId,
                      customTrailerNumber: hasCustomTrailer ? customTrailer : current.customTrailerNumber,
                    ),
                  );
                }
              } catch (vehicleErr) {
                debugPrint('⚠️ Clock-in vehicle/trailer assignment failed: $vehicleErr');
              }
            }
          }

          await _startBackgroundTrackingService(driverId, shiftId);
        }

        _lastUploadTime = null;
        _lastUploadedFixAt = null;
        _startGpsPingTimer();
      } else {
        state = state.copyWith(errorMessage: result['error'] ?? 'Clock in failed');
      }
    } catch (e) {
      // Couldn't reach the server at all — likely a driver out of signal.
      // Queue the tap locally (with the real GPS/time already captured
      // above) instead of just failing; it's retried automatically once
      // connectivity returns.
      if (!SupabaseService.isMockMode) {
        await _queuePendingAction(PendingShiftAction(
          type: 'clock_in',
          latitude: pos.latitude,
          longitude: pos.longitude,
          timestamp: DateTime.now(),
        ));
      } else {
        state = state.copyWith(errorMessage: 'Connection error during clock in.');
      }
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  bool get _requiresFieldChecks => requiresFieldChecks(_ref.read(authProvider).driver);

  /// Reloads the active shift's load/delivery state, the org's reminder
  /// threshold, and which walk-around checks are already submitted.
  Future<void> refreshShiftChecklist() async {
    final shift = state.activeShift;
    if (shift == null || !_requiresFieldChecks) return;
    final results = await Future.wait<Object?>([
      SupabaseService.fetchLoadStatus(shift.id),
      SupabaseService.fetchCompletedWalkaroundTypes(shift.id),
    ]);
    if (state.activeShift?.id != shift.id) return;
    final load = results[0] as Map<String, dynamic>?;
    final walkarounds = results[1] as Set<String>?;
    state = state.copyWith(
      // A failed lookup keeps what the app already knows.
      completedWalkarounds: walkarounds == null ? null : {...state.completedWalkarounds, ...walkarounds},
      walkaroundsKnown: walkarounds == null ? null : true,
      loadReference: load != null ? load['load_reference'] as String? : state.loadReference,
      loadDeliveredAt: load != null ? DateTime.tryParse(load['delivered_at']?.toString() ?? '') : state.loadDeliveredAt,
      currentLoadId: load != null ? load['current_load_id'] as String? : state.currentLoadId,
      loadCount: load != null ? ((load['loads'] as List?)?.length ?? (load['load_reference'] != null ? 1 : 0)) : state.loadCount,
      loadReminderMinutes: (load?['reminder_minutes'] as num?)?.toInt(),
    );
  }

  Future<Map<String, dynamic>> attachLoad(
    String loadReference,
    String? carrierName, {
    DateTime? bookedDepartureAt,
    DateTime? bookedDeliveryAt,
    String? cargoPhotoPath,
    bool trailerSealed = false,
  }) async {
    final shift = state.activeShift;
    if (shift == null) return {'success': false, 'error': 'Clock in first.'};
    final result = await SupabaseService.attachLoadReference(
      shiftId: shift.id,
      loadReference: loadReference,
      carrierName: carrierName,
      bookedDepartureAt: bookedDepartureAt,
      bookedDeliveryAt: bookedDeliveryAt,
      cargoPhotoPath: cargoPhotoPath,
      trailerSealed: trailerSealed,
    );
    if (result['success'] == true && state.activeShift?.id == shift.id) {
      state = state.copyWith(
        loadReference: loadReference,
        loadDeliveredAt: null,
        currentLoadId: result['load_id'] as String?,
        loadCount: state.loadCount + 1,
      );
      _remindedThisStop = false;
    }
    return result;
  }

  Future<Map<String, dynamic>> confirmLoadDelivered({
    required List<Map<String, dynamic>> proofs,
    String? notes,
  }) async {
    final shift = state.activeShift;
    if (shift == null) return {'success': false, 'error': 'Clock in first.'};
    final result = await SupabaseService.confirmLoadDelivered(
      shift.id,
      loadId: state.currentLoadId,
      proofs: proofs,
      notes: notes,
    );
    if (result['success'] == true && state.activeShift?.id == shift.id) {
      state = state.copyWith(
        loadDeliveredAt: DateTime.tryParse(result['delivered_at']?.toString() ?? '') ?? DateTime.now(),
        currentLoadId: null,
      );
    }
    return result;
  }

  void markWalkaroundCompleted(String checkType) {
    state = state.copyWith(completedWalkarounds: {...state.completedWalkarounds, checkType});
  }

  /// Fires one on-device reminder when the vehicle has sat within
  /// [_stationaryRadiusM] for the org's load_reminder_minutes while the
  /// shift has no load attached, or its load isn't confirmed delivered.
  void _checkLoadReminder(Position position) {
    if (!_requiresFieldChecks) return;
    // No point nagging about loads when the plan doesn't include them.
    if (!hasFeature(_ref.read(entitlementsProvider).valueOrNull, 'loads_pod')) return;
    final now = DateTime.now();
    final anchor = _stopAnchor;
    final moved = anchor == null ||
        position.speed > _movingSpeedMps ||
        GeofenceHelper.calculateDistance(anchor.latitude, anchor.longitude, position.latitude, position.longitude) > _stationaryRadiusM;
    if (moved) {
      _stopAnchor = position;
      _stoppedSince = now;
      _remindedThisStop = false;
      return;
    }
    if (_remindedThisStop || _stoppedSince == null) return;
    if (now.difference(_stoppedSince!).inMinutes < state.loadReminderMinutes) return;

    final loadReference = state.loadReference;
    if (loadReference == null) {
      NotificationService.showLoadReminder(
        title: 'Attach your load',
        body: "You've been stopped for a while with no load on this shift. Open Tachyo › Quick Actions › Attach Load.",
      );
    } else if (state.loadDeliveredAt == null) {
      NotificationService.showLoadReminder(
        title: 'Has load $loadReference been delivered?',
        body: 'If it has, confirm it in Tachyo › Quick Actions › Confirm Delivery.',
      );
    } else {
      return;
    }
    _remindedThisStop = true;
  }

  /// Couples/decouples the tractor and/or trailer on the already-active
  /// shift — called from the header toolbar's Couple/Decouple modal and
  /// from the dashboard's "No Tractor Assigned" sticky reminder. Updates
  /// local state immediately on success so the reminder/header reflect
  /// the change without waiting on the realtime shifts subscription.
  Future<bool> updateCoupling({
    String? vehicleId,
    bool clearVehicle = false,
    String? trailerId,
    String? customTrailerNumber,
    bool clearTrailer = false,
  }) async {
    final activeShift = state.activeShift;
    if (activeShift == null) return false;

    final success = await SupabaseService.updateShiftCoupling(
      shiftId: activeShift.id,
      vehicleId: vehicleId,
      clearVehicle: clearVehicle,
      trailerId: trailerId,
      customTrailerNumber: customTrailerNumber,
      clearTrailer: clearTrailer,
    );
    if (success) {
      final custom = customTrailerNumber?.trim().toUpperCase();
      final hasCustom = trailerId == null && custom != null && custom.isNotEmpty;
      final trailerChanged = clearTrailer || trailerId != null || hasCustom;
      state = state.copyWith(
        activeShift: activeShift.copyWith(
          vehicleId: clearVehicle ? null : (vehicleId ?? activeShift.vehicleId),
          trailerId: trailerChanged ? trailerId : activeShift.trailerId,
          customTrailerNumber: trailerChanged ? (hasCustom ? custom : null) : activeShift.customTrailerNumber,
        ),
      );
    }
    return success;
  }

  /// End current shift (clock-out)
  Future<void> clockOut() async {
    final activeShift = state.activeShift;
    if (activeShift == null) return;

    state = state.copyWith(isLoading: true, clearErrorMessage: true);

    final pos = state.currentPosition;
    if (pos == null) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Unable to clock out. GPS location is required.',
      );
      return;
    }

    try {
      Map<String, dynamic> result;
      if (SupabaseService.isMockMode) {
        result = await SupabaseService.mockEndShift(activeShift.id, pos.latitude, pos.longitude);
      } else {
        try {
          final response = await SupabaseService.client.rpc(
            'end_shift',
            params: {
              'p_shift_id': activeShift.id,
              'p_latitude': pos.latitude,
              'p_longitude': pos.longitude,
            },
          );
          result = response as Map<String, dynamic>;
        } catch (_) {
          result = {'success': false, 'error': 'RPC error'};
        }

        // Direct update fallback if geofence was rejected by old SQL RPC
        if (result['success'] != true) {
          final res = await SupabaseService.client
              .from('shifts')
              .update({
                'end_time': DateTime.now().toUtc().toIso8601String(),
                'end_lat': pos.latitude,
                'end_lng': pos.longitude,
                'status': 'completed',
              })
              .eq('id', activeShift.id)
              .select()
              .single();
          result = {'success': true, 'shift': res};
        }
      }

      if (result['success'] == true) {
        final completedShift = activeShift.copyWith(
          endTime: DateTime.now(),
          status: 'completed',
          totalHours: (result['total_hours'] as num?)?.toDouble(),
          effectiveRate: (result['effective_rate'] as num?)?.toDouble(),
          totalPay: (result['total_pay'] as num?)?.toDouble(),
          nightOutStatus: (result['night_out_status'] as String?) ?? activeShift.nightOutStatus,
          nightOutAmount: (result['night_out_amount'] as num?)?.toDouble() ?? activeShift.nightOutAmount,
          overrideRate: result['override_applied'] == true ? 18.00 : null,
        );
        
        _lastCompletedShiftId = activeShift.id; // Mark shift ID as completed to ignore stale stream frames
        
        state = state.copyWith(
          clearActiveShift: true,
          lastCompletedShift: completedShift,
        );
        await _stopBackgroundTrackingService();
        _stopGpsPingTimer();
      } else {
        state = state.copyWith(errorMessage: result['error'] ?? 'Clock out failed');
      }
    } catch (e) {
      // Same offline handling as clock-in — this time the shift being
      // ended is already real and confirmed, so the active-shift panel
      // stays exactly as it is; only the clock-out tap itself is queued.
      if (!SupabaseService.isMockMode) {
        await _queuePendingAction(PendingShiftAction(
          type: 'clock_out',
          shiftId: activeShift.id,
          latitude: pos.latitude,
          longitude: pos.longitude,
          timestamp: DateTime.now(),
        ));
      } else {
        state = state.copyWith(errorMessage: 'Connection error during clock out.');
      }
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  /// Night out: the working day ends at [tappedAt] (paid time stops there), the
  /// rest is recorded and the night out goes to the office for approval. The
  /// next clock-in is a new day. Works anywhere, not just at a depot.
  Future<bool> startNightOut(double restHours, DateTime tappedAt) async {
    final activeShift = state.activeShift;
    if (activeShift == null || activeShift.status != 'active') {
      state = state.copyWith(errorMessage: 'A night out can only start during an active shift.');
      return false;
    }

    state = state.copyWith(isLoading: true, clearErrorMessage: true);
    try {
      final until = tappedAt.add(Duration(minutes: (restHours * 60).round()));
      if (SupabaseService.isMockMode) {
        NightRest.mock = NightRest(startedAt: tappedAt, until: until);
      } else {
        final pos = state.currentPosition;
        await SupabaseService.client.rpc('start_night_out', params: {
          'p_shift_id': activeShift.id,
          'p_rest_hours': restHours,
          'p_tapped_at': tappedAt.toUtc().toIso8601String(),
          'p_latitude': pos?.latitude,
          'p_longitude': pos?.longitude,
        });
      }
      _lastCompletedShiftId = activeShift.id;
      state = state.copyWith(clearActiveShift: true, clearLastCompletedShift: true);
      await _stopBackgroundTrackingService();
      _stopGpsPingTimer();
      try {
        await NotificationService.scheduleRestOver(until);
      } catch (e) {
        debugPrint('Could not schedule the rest reminder: $e');
      }
      return true;
    } on PostgrestException catch (e) {
      state = state.copyWith(errorMessage: e.message);
      return false;
    } catch (e) {
      debugPrint('Error starting night out: $e');
      state = state.copyWith(errorMessage: 'No connection. Your night out has not started: try again.');
      return false;
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  void clearCompletedShift() {
    state = state.copyWith(clearLastCompletedShift: true);
  }

  void clearError() {
    state = state.copyWith(clearErrorMessage: true);
  }

  /// Manually inject a mock position for local testing
  void mockLocation(double lat, double lng) {


    if (state.isPlaybackRunning) {
      stopRoutePlayback();
    }

    // Cancel live GPS stream and background service so they don't overwrite our mock coordinate
    _positionSubscription?.cancel();
    _positionSubscription = null;
    _traceletSubscription?.cancel();
    _traceletSubscription = null;
    _heartbeatSubscription?.cancel();
    _heartbeatSubscription = null;
    if (!kIsWeb) {
      tl.Tracelet.stop();
    }

    final mockPos = Position(
      latitude: lat,
      longitude: lng,
      timestamp: DateTime.now(),
      accuracy: 5.0,
      altitude: 0.0,
      altitudeAccuracy: 0.0,
      heading: 0.0,
      headingAccuracy: 0.0,
      speed: 0.0,
      speedAccuracy: 0.0,
    );

    _handleNewPosition(mockPos, forceUpload: true);
  }

  /// Start automatic route playback simulation
  void startRoutePlayback() {
    if (state.isPlaybackRunning) return;

    state = state.copyWith(isPlaybackRunning: true, clearErrorMessage: true);

    // Cancel live subscription so it doesn't interfere
    _positionSubscription?.cancel();
    _positionSubscription = null;
    _traceletSubscription?.cancel();
    _traceletSubscription = null;
    _heartbeatSubscription?.cancel();
    _heartbeatSubscription = null;
    if (!kIsWeb) {
      tl.Tracelet.stop();
    }

    _playbackTimer?.cancel();
    _playbackTimer = Timer.periodic(const Duration(seconds: 4), (timer) {
      if (_playbackForward) {
        _playbackIndex++;
        if (_playbackIndex >= routeWaypoints.length) {
          _playbackIndex = routeWaypoints.length - 1;
          _playbackForward = false;
        }
      } else {
        _playbackIndex--;
        if (_playbackIndex < 0) {
          _playbackIndex = 0;
          _playbackForward = true;
        }
      }

      _injectWaypointAt(_playbackIndex);
    });

    // Run first position injection instantly
    _injectWaypointAt(_playbackIndex);
  }

  /// Stop automatic route playback simulation
  void stopRoutePlayback() {
    if (!state.isPlaybackRunning) return;

    _playbackTimer?.cancel();
    _playbackTimer = null;
    state = state.copyWith(isPlaybackRunning: false);

    // Resume live GPS updates (automatically starts background service if active shift exists)
    startRealtimeLocationListener();
  }

  void _injectWaypointAt(int index) {
    final point = routeWaypoints[index];
    final mockPos = Position(
      latitude: point.latitude,
      longitude: point.longitude,
      timestamp: DateTime.now(),
      accuracy: 5.0,
      altitude: 0.0,
      altitudeAccuracy: 0.0,
      heading: 0.0,
      headingAccuracy: 0.0,
      speed: 18.78, // ~42 mph (makes the driver status appear "moving" in admin dashboard)
      speedAccuracy: 0.0,
    );
    _handleNewPosition(mockPos, forceUpload: true);
  }

  StreamSubscription<List<Map<String, dynamic>>>? _shiftRealtimeSubscription;

  void startRealtimeShiftListener(String driverId) {
    _shiftRealtimeSubscription?.cancel();
    
    debugPrint('SUBSCRIBING TO REALTIME SHIFTS FOR DRIVER: $driverId');
    
    _shiftRealtimeSubscription = SupabaseService.client
        .from('shifts')
        .stream(primaryKey: ['id'])
        .eq('driver_id', driverId)
        .listen((List<Map<String, dynamic>> shiftsList) {
          debugPrint('REALTIME SHIFTS RECEIVED: ${shiftsList.length} rows');
          
          final activeShiftMap = shiftsList.firstWhere(
            (s) => (s['status'] == 'active' || s['status'] == 'in_progress') && s['end_time'] == null,
            orElse: () => <String, dynamic>{},
          );

          if (activeShiftMap.isEmpty) {
            if (state.activeShift != null) {
              final oldActiveShiftId = state.activeShift!.id;
              final completedShiftMap = shiftsList.firstWhere(
                (s) => s['id'] == oldActiveShiftId && s['status'] == 'completed',
                orElse: () => <String, dynamic>{},
              );
              DriverShift? completedShift;
              if (completedShiftMap.isNotEmpty) {
                completedShift = DriverShift.fromJson(completedShiftMap);
              }

              debugPrint('Shift ended (clocked out or closed by dispatcher). Resetting active shift while maintaining persistent auth session.');
              if (state.isPlaybackRunning) {
                stopRoutePlayback();
              }
              state = state.copyWith(
                clearActiveShift: true,
                lastCompletedShift: completedShift ?? state.lastCompletedShift,
              );
              _stopGpsPingTimer();
              unawaited(_stopBackgroundTrackingService());
            }
          } else {
            final activeShift = DriverShift.fromJson(activeShiftMap);
            debugPrint('Active shift found: ${activeShift.id}, Status: ${activeShift.status}');
            
            // Check if this is a stale active shift event (already completed locally)
            if (activeShift.id == _lastCompletedShiftId) {
              debugPrint('Stale active shift stream event received for completed shift ${activeShift.id}. Ignoring.');
              if (state.activeShift != null) {
                state = state.copyWith(clearActiveShift: true);
              }
              return;
            }

            if (state.activeShift?.id != activeShift.id ||
                state.activeShift?.nightOutStatus != activeShift.nightOutStatus ||
                state.activeShift?.nightOutAmount != activeShift.nightOutAmount) {
              debugPrint('Active shift or Night Out status updated: ${activeShift.nightOutStatus}');
              final isNewShift = state.activeShift?.id != activeShift.id;
              state = state.copyWith(activeShift: activeShift);
              _startGpsPingTimer();
              // A shift that didn't start through clockIn()/loadActiveShift()
              // (e.g. opened by the office) still needs background tracking.
              if (isNewShift && !kIsWeb) {
                unawaited(_startBackgroundTrackingService(driverId, activeShift.id));
              }
              
              final pos = state.currentPosition;
              if (pos != null) {
                _maybeUploadPing(pos, forceUpload: true);
              }
            }
          }
        }, onError: (error, stackTrace) {
          debugPrint('REALTIME SHIFTS STREAM ERROR: $error');
          debugPrint('$stackTrace');
        });
  }

  /// Send immediate SOS emergency alert to database/dispatch
  Future<bool> sendSOSAlert() async {
    final driverId = SupabaseService.currentDriverId;
    final shiftId = state.activeShift?.id;
    var position = state.currentPosition;

    // state.currentPosition is only populated once the background GPS
    // stream has emitted at least one fix — on a slow/denied-permission
    // start, or right after a fresh app load, it can still be null even
    // though the driver has an active shift. Rather than failing an
    // emergency alert on that timing gap, try one on-demand fix (this
    // also drives the OS permission prompt if it was never answered).
    if (position == null) {
      position = await LocationService.getCurrentPosition();
      if (position != null) {
        state = state.copyWith(currentPosition: position);
      }
    }

    if (driverId == null || shiftId == null) {
      debugPrint('SOS failed: Missing driver or active shift');
      state = state.copyWith(errorMessage: 'You need an active shift to send an SOS alert.');
      return false;
    }
    if (position == null) {
      debugPrint('SOS failed: No GPS coordinate available');
      state = state.copyWith(
        errorMessage: 'Enable location access so dispatch can see where you are, then try again.',
      );
      return false;
    }

    try {
      if (SupabaseService.isMockMode) {
        debugPrint('MOCK SOS Sent: Lat: ${position.latitude}, Lng: ${position.longitude}');
        return true;
      }

      final payload = {
        'driver_id': driverId,
        'shift_id': shiftId,
        'latitude': position.latitude,
        'longitude': position.longitude,
        'acknowledged': false,
      };

      await SupabaseService.client.from('sos_alerts').insert(payload);
      debugPrint('SOS alert sent successfully!');
      return true;
    } catch (e) {
      debugPrint('Error sending SOS alert: $e');
      return false;
    }
  }

  /// Reset all shift states and cancel active subscriptions on logout
  void reset() {
    _shiftRealtimeSubscription?.cancel();
    _shiftRealtimeSubscription = null;
    _positionSubscription?.cancel();
    _positionSubscription = null;
    _traceletSubscription?.cancel();
    _traceletSubscription = null;
    _heartbeatSubscription?.cancel();
    _heartbeatSubscription = null;
    if (!kIsWeb) {
      tl.Tracelet.stop();
    }
    _playbackTimer?.cancel();
    _playbackTimer = null;
    _pendingActionRetryTimer?.cancel();
    _pendingActionRetryTimer = null;
    _lastCompletedShiftId = null;
    _lastUploadTime = null;
    _lastUploadedFixAt = null;
    _stopAnchor = null;
    _stoppedSince = null;
    _remindedThisStop = false;
    state = const ShiftState();
    debugPrint('ShiftNotifier state reset completed on logout.');
  }

  @override
  void dispose() {
    _shiftRealtimeSubscription?.cancel();
    _positionSubscription?.cancel();
    _traceletSubscription?.cancel();
    _playbackTimer?.cancel();
    _pendingActionRetryTimer?.cancel();
    super.dispose();
  }
}

final shiftProvider = StateNotifierProvider<ShiftNotifier, ShiftState>((ref) {
  return ShiftNotifier(ref);
});
