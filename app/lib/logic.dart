const props = [
  'sponge', 'banana', 'kettle', 'clover', 'spoon', 'ticket', 'lemon', 'key',
  'mug', 'pencil', 'sock', 'apple', 'coin', 'ribbon', 'candle', 'button',
  'marble', 'stamp', 'leaf', 'cup', 'brick', 'glove', 'shell', 'bead',
  'chalk', 'fork', 'bell', 'card', 'stone', 'yarn', 'bottle', 'clip',
  'dice', 'feather', 'nut', 'pin', 'rope', 'tape', 'wheel', 'whistle',
];

int fnv1a(String text) {
  var h = 2166136261;
  for (final c in text.codeUnits) {
    h ^= c;
    h = (h * 16777619) & 0xFFFFFFFF;
  }
  return h;
}

String stampFor(String cycleId, String localDayKey) {
  return props[fnv1a('$cycleId:$localDayKey') % props.length];
}

bool needsPro(int lengthDays) => lengthDays != 7 && lengthDays != 14 && lengthDays != 30;

int windowCount(int lengthDays, int cadenceDays) => (lengthDays / cadenceDays).ceil();

int windowIndex(String startDayKey, String dayKey, int cadenceDays) {
  final start = DateTime.parse('${startDayKey}T00:00:00Z');
  final day = DateTime.parse('${dayKey}T00:00:00Z');
  final days = day.difference(start).inDays;
  if (days < 0) return -1;
  return days ~/ cadenceDays;
}

int groupFloor(int windows, int size) {
  const floor = {3: 80, 4: 73, 5: 67, 6: 60, 7: 53, 8: 47};
  final pct = floor[size];
  if (pct == null) throw ArgumentError('size');
  return (windows * pct / 100).round();
}

int majority(int eligible) => eligible ~/ 2 + 1;

String resolveVote({
  required int yes,
  required int no,
  required int eligible,
  required bool everyoneVoted,
  required bool windowEnded,
}) {
  final need = majority(eligible);
  if (yes >= need) return 'yes';
  if (no >= need) return 'no';
  if (everyoneVoted) return yes > no ? 'yes' : 'no';
  if (windowEnded) return 'no';
  return 'pending';
}

String? createRoomError({required String mode, required int size, required int lengthDays, required bool pro}) {
  final sizeOk = mode == 'solo' ? size == 1 : size >= 3 && size <= 8;
  if (!sizeOk) return 'crew size';
  if (needsPro(lengthDays) && !pro) return 'pro required';
  return null;
}

bool safeToShow(String adult, String violence) {
  const blocked = {'LIKELY', 'VERY_LIKELY'};
  return !blocked.contains(adult) && !blocked.contains(violence);
}

String judgeSolo(String text, String stamp, String evidence, int mediaCount) {
  final mentions = text.toLowerCase().contains(stamp.toLowerCase());
  if (!mentions || text.trim().length < 8) return 'no';
  if (evidence == 'visual' && mediaCount < 1) return 'no';
  return 'yes';
}

class MemberState {
  MemberState({
    required this.freezesLeft,
    required this.openDebts,
    required this.defaults,
    required this.paw,
    required this.missedStreak,
    required this.passedStreak,
    this.status = 'active',
  });

  final int freezesLeft;
  final List<int> openDebts;
  final List<int> defaults;
  final bool paw;
  final int missedStreak;
  final int passedStreak;
  final String status;

  MemberState copy({
    int? freezesLeft,
    List<int>? openDebts,
    List<int>? defaults,
    bool? paw,
    int? missedStreak,
    int? passedStreak,
    String? status,
  }) {
    return MemberState(
      freezesLeft: freezesLeft ?? this.freezesLeft,
      openDebts: openDebts ?? this.openDebts,
      defaults: defaults ?? this.defaults,
      paw: paw ?? this.paw,
      missedStreak: missedStreak ?? this.missedStreak,
      passedStreak: passedStreak ?? this.passedStreak,
      status: status ?? this.status,
    );
  }
}

MemberState applyDefault(MemberState member, int window) {
  if (member.defaults.contains(window)) return member;
  return member.copy(
    defaults: [...member.defaults, window],
    openDebts: member.openDebts.where((w) => w != window).toList(),
    paw: true,
    passedStreak: 0,
    freezesLeft: member.freezesLeft > 0 ? member.freezesLeft - 1 : 0,
  );
}

MemberState missWindow(MemberState member, int window, String difficulty) {
  if (member.defaults.contains(window) || member.openDebts.contains(window)) return member;
  final cap = difficulty == 'hard' ? 1 : 2;
  var next = member.copy(missedStreak: member.missedStreak + 1, passedStreak: 0);
  if (next.openDebts.isNotEmpty) {
    for (final open in [...next.openDebts]) {
      next = applyDefault(next, open);
    }
  }
  next = next.defaults.length >= cap ? applyDefault(next, window) : next.copy(openDebts: [...next.openDebts, window]);
  if (next.missedStreak >= 3) next = next.copy(status: 'inactive');
  return next;
}

bool clarifyOk(String text) {
  final words = text.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).length;
  return words >= 4 && !RegExp(r'\b(healthier|better|more|try|stuff|things)\b', caseSensitive: false).hasMatch(text);
}

Never submitAppeal(String mode) {
  if (mode == 'crew') throw StateError('The room decides.');
  throw StateError('Solo has no appeal beyond the one retry.');
}
