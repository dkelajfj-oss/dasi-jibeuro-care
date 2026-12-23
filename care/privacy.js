import { api, $, policy } from './common.js';
$('#privacy').innerHTML = policy(await api('bootstrap').catch(() => null));
