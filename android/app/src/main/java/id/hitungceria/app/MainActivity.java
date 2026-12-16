package id.hitungceria.app;

import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        final Bridge bridge = getBridge();
        final SharedPreferences preferences = getSharedPreferences("hc-asset-upgrades", MODE_PRIVATE);
        final int assetVersion = 101;
        if (preferences.getInt("asset-version", 0) >= assetVersion) return;
        // Invalidate HTTP assets, never localStorage, IndexedDB or pupil progress.
        bridge.getWebView().clearCache(true);
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            private boolean scheduled = false;
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (scheduled || !Uri.parse(bridge.getLocalUrl()).getHost().equals(Uri.parse(url).getHost())) return;
                scheduled = true;
                // Old APKs registered a web SW. Its CacheStorage may otherwise mask
                // newly packaged HTML/JS after an in-place APK upgrade.
                String script = "(function(){var jobs=[];"
                    + "if('serviceWorker' in navigator)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister();}));}));"
                    + "if(window.caches)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('hitung-ceria-')===0;}).map(function(k){return caches.delete(k);}));}));"
                    + "Promise.all(jobs).then(function(){location.reload();}).catch(function(){location.reload();});})()";
                preferences.edit().putInt("asset-version", assetVersion).apply();
                view.evaluateJavascript(script, null);
            }
        });
    }
}
