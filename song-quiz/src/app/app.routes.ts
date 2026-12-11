import { Routes } from '@angular/router';
import { Home } from './home/home';
import { LobbyComponent } from './lobby/lobby';
import { Game } from './game/game';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'lobby', component: LobbyComponent },
  { path: 'game', component: Game },
  { path: '**', redirectTo: '' },
];
