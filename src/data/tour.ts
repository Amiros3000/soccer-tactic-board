// The short walk through the board shown to new users.
export interface TourStep {
  title: string;
  text: string;
  /** The step moves on by itself when the user does the thing it asks for. */
  auto?: boolean;
}

export const TOUR: TourStep[] = [
  { title: 'Drag a player', text: 'Move any player on the pitch. The lines show which passes are open, and the coach\'s read below changes as you move.', auto: true },
  { title: 'Switch a lens', text: 'Lenses change what the board draws. Turn on Space or Shape under "Lenses" below.', auto: true },
  { title: 'Build a move', text: 'Press "Next phase" under the pitch, move the players to where they go next, then press play.' },
  { title: 'More than the board', text: 'Learn has short lessons and Train has quick challenges. The level check takes a minute and tells you where to start.' },
];
