package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;
import com.nhom36.cafeadmin.api.AdminModels.DonHang;
import java.util.ArrayList;
import java.util.List;

final class OrderAdapter extends RecyclerView.Adapter<OrderAdapter.OrderHolder> {
    interface CardBinder {
        View create(Context context, DonHang order);
    }

    private final List<DonHang> orders = new ArrayList<>();
    private final CardBinder binder;

    OrderAdapter(CardBinder binder) {
        this.binder = binder;
        setHasStableIds(true);
    }

    void submit(List<DonHang> items) {
        orders.clear();
        orders.addAll(items);
        notifyDataSetChanged();
    }

    @Override public long getItemId(int position) { return orders.get(position).id; }
    @Override public int getItemCount() { return orders.size(); }

    @NonNull
    @Override public OrderHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        FrameLayout card = new FrameLayout(parent.getContext());
        card.setLayoutParams(new RecyclerView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        return new OrderHolder(card);
    }

    @Override public void onBindViewHolder(@NonNull OrderHolder holder, int position) {
        holder.card.removeAllViews();
        holder.card.addView(binder.create(holder.card.getContext(), orders.get(position)));
    }

    static final class OrderHolder extends RecyclerView.ViewHolder {
        final FrameLayout card;
        OrderHolder(FrameLayout card) { super(card); this.card = card; }
    }
}
