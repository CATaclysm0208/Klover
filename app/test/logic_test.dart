import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:klover/logic.dart';

void main() {
  test('stamp vectors match the shared file', () {
    final file = jsonDecode(File('vectors/stamp.json').readAsStringSync()) as Map<String, dynamic>;
    expect(file['props'], props);
    for (final item in file['cases'] as List) {
      final row = item as Map<String, dynamic>;
      expect(stampFor(row['cycleId'] as String, row['localDayKey'] as String), row['stamp']);
    }
  });

  test('floors, votes, pro, and debt match the server', () {
    expect(windowCount(14, 2), 7);
    expect(groupFloor(30, 3), 24);
    expect(groupFloor(30, 4), 22);
    expect(groupFloor(30, 5), 20);
    expect(resolveVote(yes: 1, no: 0, eligible: 2, everyoneVoted: false, windowEnded: true), 'no');
    expect(resolveVote(yes: 2, no: 0, eligible: 2, everyoneVoted: true, windowEnded: false), 'yes');
    expect(createRoomError(mode: 'crew', size: 9, lengthDays: 14, pro: false), 'crew size');
    expect(createRoomError(mode: 'crew', size: 3, lengthDays: 60, pro: false), 'pro required');
    expect(createRoomError(mode: 'solo', size: 1, lengthDays: 7, pro: false), isNull);
    var person = MemberState(freezesLeft: 2, openDebts: const [], defaults: const [], paw: false, missedStreak: 0, passedStreak: 0);
    person = missWindow(person, 0, 'middle');
    final once = applyDefault(person, 0);
    final twice = applyDefault(once, 0);
    expect(twice.freezesLeft, once.freezesLeft);
    expect(safeToShow('VERY_LIKELY', 'UNLIKELY'), isFalse);
    expect(clarifyOk('eat healthier'), isFalse);
    expect(clarifyOk('Cook dinner at home tonight'), isTrue);
    expect(() => submitAppeal('crew'), throwsA(isA<StateError>()));
  });
}
