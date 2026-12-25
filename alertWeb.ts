// No navegador, Alert.alert do React Native não faz nada: avisos somem e
// confirmações (ex.: "Cancelar pedido") nunca executam. Aqui ele passa a usar
// as caixas do próprio navegador. No Android/iOS nada muda.
import { Alert, Platform } from 'react-native';

type Button = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title?: string, message?: string, buttons?: Button[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    if (!buttons || buttons.length < 2) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }
    const cancel = buttons.find((b) => b.style === 'cancel');
    const action = buttons.find((b) => b !== cancel);
    (window.confirm(text) ? action : cancel)?.onPress?.();
  };
}
