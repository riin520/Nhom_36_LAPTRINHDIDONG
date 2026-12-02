package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

public class HealthResponse {
    @SerializedName("status") public String status;
    @SerializedName("db") public Boolean db;
}
