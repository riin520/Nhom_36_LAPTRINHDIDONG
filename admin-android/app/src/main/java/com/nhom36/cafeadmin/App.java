package com.nhom36.cafeadmin;

public final class App {
    private static App instance;
    private android.content.Context context;

    private App() {}

    public static App getInstance() {
        if (instance == null) instance = new App();
        return instance;
    }

    public void setContext(android.content.Context context) { this.context = context; }
    public android.content.Context getContext() { return context; }
}
