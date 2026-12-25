package com.fogestudio.pocmon;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Map;

/** The things a browser does for the web app that a WebView does not. */
@CapacitorPlugin(name = "Pocmon")
public class PocmonPlugin extends Plugin {

    private int background = Color.WHITE;

    private SharedPreferences storage() {
        return getContext().getSharedPreferences("pocmon", Context.MODE_PRIVATE);
    }

    /** Everything saved with store(). See src/utils/keepStorage.ts. */
    @PluginMethod
    public void loadStorage(PluginCall call) {
        JSObject items = new JSObject();
        for (Map.Entry<String, ?> item : storage().getAll().entrySet()) items.put(item.getKey(), (String) item.getValue());
        call.resolve(new JSObject().put("items", items));
    }

    /** Save one item, or remove it if there is no value. commit() returns once it is on disk. */
    @PluginMethod
    public void store(PluginCall call) {
        if (storage().edit().putString(call.getString("key"), call.getString("value")).commit()) call.resolve();
        else call.reject("This could not be saved.");
    }

    /** Let the person choose where to save a file. Resolves with whether they did. */
    @PluginMethod
    public void saveFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name"));
        startActivityForResult(call, intent, "fileChosen");
    }

    @ActivityCallback
    private void fileChosen(PluginCall call, ActivityResult result) {
        // Android can close the app while the file screen is open, and then the call is gone.
        if (call == null) return;
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException("The file could not be opened.");
                out.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            } catch (Exception e) {
                call.reject("The file could not be saved.", e);
                return;
            }
            call.resolve(new JSObject().put("saved", true));
        });
    }

    /** Capacitor would put the whole file in here, and Android crashes an app that saves more than about 1 MB. */
    @Override
    protected Bundle saveInstanceState() {
        return null;
    }

    /** Show Google's account list and resolve with an ID token for Firebase. */
    @PluginMethod
    public void googleIdToken(PluginCall call) {
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(call.getString("clientId", "")).build())
            .build();
        CredentialManager.create(getContext()).getCredentialAsync(
            getActivity(),
            request,
            null,
            ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    try {
                        String token = GoogleIdTokenCredential.createFrom(response.getCredential().getData()).getIdToken();
                        call.resolve(new JSObject().put("idToken", token));
                    } catch (Exception e) {
                        call.reject("Google sign-in did not finish. Try again.", e);
                    }
                }

                @Override
                public void onError(GetCredentialException e) {
                    boolean cancelled = e instanceof GetCredentialCancellationException;
                    call.reject(cancelled ? "Google sign-in was cancelled." : "Google sign-in did not work: " + e.getMessage(), e);
                }
            }
        );
    }

    /** Colour the strips behind the status and navigation bars. */
    @PluginMethod
    public void setBackground(PluginCall call) {
        background = Color.parseColor(call.getString("color"));
        getActivity().runOnUiThread(() -> {
            decor().setBackgroundColor(background);
            call.resolve();
        });
    }

    /** Capacitor's SystemBars puts its own colour back in a posted task, so this waits until after it. */
    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        decor().post(() -> decor().post(() -> decor().setBackgroundColor(background)));
    }

    private View decor() {
        return getActivity().getWindow().getDecorView();
    }
}
