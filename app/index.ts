import { registerGlobals } from '@livekit/react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// Required by @livekit/react-native before any WebRTC APIs are used
registerGlobals();

registerRootComponent(App);
