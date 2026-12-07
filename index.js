import 'react-native-gesture-handler';
import '@react-native-firebase/app';
import { AppRegistry } from 'react-native';

import App from './App';
import { name as appName } from './app.json';
import {
  registerFcmBackgroundHandler,
  registerNotifeeBackgroundHandler,
} from './src/lib/pushNotifications';

// Register before the React tree mounts (required for background/terminated FCM + Notifee taps).
registerFcmBackgroundHandler();
registerNotifeeBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
