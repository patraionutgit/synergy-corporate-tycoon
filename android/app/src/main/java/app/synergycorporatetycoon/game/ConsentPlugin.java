package app.synergycorporatetycoon.game;

import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Gives the game the IAB purposes the player accepted in Google's consent message ("1" = accepted). */
@CapacitorPlugin(name = "Consent")
public class ConsentPlugin extends Plugin {

    @PluginMethod
    public void getPurposes(PluginCall call) {
        Context context = getContext();
        String purposes = context
            .getSharedPreferences(context.getPackageName() + "_preferences", Context.MODE_PRIVATE)
            .getString("IABTCF_PurposeConsents", "");
        JSObject result = new JSObject();
        result.put("purposes", purposes);
        call.resolve(result);
    }
}
