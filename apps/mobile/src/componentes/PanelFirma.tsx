import { type ComponentType, type Ref, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { colores, estilos } from '../ui';

/* Lienzo HTML dentro de un WebView: así se firma con el dedo sin instalar otra librería. */
const HTML = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;background:#fffdf9;overflow:hidden;touch-action:none}
canvas{position:absolute;inset:0;width:100%;height:100%}
#l{position:absolute;left:8%;right:8%;bottom:34px;border-bottom:1px solid #c9bfb3}
#p{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:15px sans-serif;color:#7a6a5c;pointer-events:none}</style></head>
<body><div id="l"></div><div id="p">Firma aquí con el dedo</div><canvas id="c"></canvas><script>
var c=document.getElementById('c'),p=document.getElementById('p'),x=c.getContext('2d'),d=false,u=null,s=window.devicePixelRatio||1;
function prep(){c.width=c.clientWidth*s;c.height=c.clientHeight*s;x.setTransform(s,0,0,s,0,0);x.lineCap='round';x.lineJoin='round';x.strokeStyle='#1b2a4a';x.lineWidth=2.6;p.style.display='flex';}
prep();
function pt(e){var r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
c.addEventListener('pointerdown',function(e){d=true;u=pt(e);p.style.display='none';x.beginPath();x.arc(u.x,u.y,1.2,0,7);x.fillStyle='#1b2a4a';x.fill();});
c.addEventListener('pointermove',function(e){if(!d)return;var q=pt(e);x.beginPath();x.moveTo(u.x,u.y);x.lineTo(q.x,q.y);x.stroke();u=q;});
function fin(){if(!d)return;d=false;window.ReactNativeWebView.postMessage(c.toDataURL('image/png'));}
c.addEventListener('pointerup',fin);c.addEventListener('pointercancel',fin);
window.borrar=function(){prep();window.ReactNativeWebView.postMessage('');};
</script></body></html>`;

/* Mismo arreglo que en el viaje 3D: los tipos de WebView no encajan con React 19 */
interface Lienzo {
  injectJavaScript: (js: string) => void;
}
const Web = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<Lienzo> }>;

export function PanelFirma({
  alCambiar,
  alTocar,
  firmado,
}: {
  alCambiar: (png: string | null) => void;
  /** true mientras el dedo está en el recuadro: sirve para bloquear el scroll de la pantalla */
  alTocar?: (tocando: boolean) => void;
  firmado: boolean;
}) {
  const web = useRef<Lienzo>(null);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={estilos.etiqueta}>Dibuja tu firma</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Borrar la firma"
          disabled={!firmado}
          onPress={() => web.current?.injectJavaScript('window.borrar();true;')}
          hitSlop={10}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: firmado ? 1 : 0.4 }}
        >
          <Ionicons name="trash-outline" size={18} color={colores.primario} />
          <Text style={{ color: colores.primario, fontWeight: '700' }}>Borrar</Text>
        </Pressable>
      </View>
      <View
        onTouchStart={() => alTocar?.(true)}
        onTouchEnd={() => alTocar?.(false)}
        onTouchCancel={() => alTocar?.(false)}
        style={{
          height: 180,
          borderRadius: 12,
          overflow: 'hidden',
          borderWidth: 2,
          borderStyle: firmado ? 'solid' : 'dashed',
          borderColor: firmado ? colores.verde : '#d8cfc4',
        }}
        accessibilityLabel={firmado ? 'Tu firma dibujada' : 'Recuadro de firma vacío'}
      >
        <Web
          ref={web}
          originWhitelist={['*']}
          source={{ html: HTML }}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          onMessage={(e: { nativeEvent: { data: string } }) => alCambiar(e.nativeEvent.data || null)}
          style={{ backgroundColor: '#fffdf9' }}
        />
      </View>
    </View>
  );
}
