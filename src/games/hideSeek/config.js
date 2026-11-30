// Content for the landing page and the how-to-play tips. Mafia Hunt has no hints or undo, and no solo levels.
export const config = {
  hints: 0,
  undos: 0,
  achievements: [],

  tutorial: [
    { icon: '🕵️', title: 'The mafia hunt, everyone else hides', body: 'When the game starts, one random player becomes the mafia and carries a gun. With nine players the host can choose two mafia. Everyone else is a villager and gets 15 seconds to hide before the mafia are let loose.' },
    { icon: '🏠', title: 'Use the walls', body: 'There are five big maps, from crates and houses to a maze and a forest. Walls block your view and the bullets, so duck behind one and the mafia cannot see you until they come round the corner. The small map in the corner shows where the walls are.' },
    { icon: '🔦', title: 'You only see what is near', body: 'Villagers see a small circle around them. The mafia only see a 120 degree cone in the direction they aim, and nobody sees through walls. Players you cannot see are not shown at all, not even on the small map.' },
    { icon: '🚨', title: 'Tips and alarms', body: 'Every 30 seconds the mafia get an arrow pointing toward one villager. That villager hears an alarm, so they know it is time to find a new hiding place.' },
    { icon: '🔫', title: 'Shoot to win', body: 'The mafia aims with the mouse and clicks or presses Space to fire. A hit takes a villager out. Take everyone out before the time runs down and the mafia wins.' },
    { icon: '⏱️', title: 'Survive the clock', body: 'The host picks how long a round lasts. If even one villager is still alive when it ends, the villagers win.' },
    { icon: '📶', title: 'Play on the same Wi-Fi', body: 'One computer runs the game server. Everyone else opens its address on their phone or laptop and joins with the room code.' },
  ],
}
