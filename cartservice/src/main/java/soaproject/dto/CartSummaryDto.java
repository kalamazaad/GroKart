package soaproject.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import soaproject.model.CartItem;

public class CartSummaryDto {

	private List<CartItem> items;
	private int totalItems;
	private BigDecimal subtotal;
	private BigDecimal shippingFee;
	private BigDecimal totalAmount;
	private boolean freeShippingEligible;

	public CartSummaryDto() {
	}

	public CartSummaryDto(List<CartItem> items) {
		this.items = items;
		int count = 0;
		BigDecimal sum = BigDecimal.ZERO;

		if (items != null) {
			for (CartItem item : items) {
				count += (item.getQuantity() != null ? item.getQuantity() : 0);
				BigDecimal itemPrice = item.getPrice() != null ? item.getPrice() : BigDecimal.ZERO;
				int qty = item.getQuantity() != null ? item.getQuantity() : 0;
				sum = sum.add(itemPrice.multiply(BigDecimal.valueOf(qty)));
			}
		}

		this.totalItems = count;
		this.subtotal = sum.setScale(2, RoundingMode.HALF_UP);
		this.freeShippingEligible = this.subtotal.compareTo(BigDecimal.valueOf(50.00)) >= 0 || count == 0;
		this.shippingFee = (this.freeShippingEligible || count == 0) ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP) : BigDecimal.valueOf(5.00).setScale(2, RoundingMode.HALF_UP);
		this.totalAmount = this.subtotal.add(this.shippingFee).setScale(2, RoundingMode.HALF_UP);
	}

	public List<CartItem> getItems() {
		return items;
	}

	public void setItems(List<CartItem> items) {
		this.items = items;
	}

	public int getTotalItems() {
		return totalItems;
	}

	public void setTotalItems(int totalItems) {
		this.totalItems = totalItems;
	}

	public BigDecimal getSubtotal() {
		return subtotal;
	}

	public void setSubtotal(BigDecimal subtotal) {
		this.subtotal = subtotal;
	}

	public BigDecimal getShippingFee() {
		return shippingFee;
	}

	public void setShippingFee(BigDecimal shippingFee) {
		this.shippingFee = shippingFee;
	}

	public BigDecimal getTotalAmount() {
		return totalAmount;
	}

	public void setTotalAmount(BigDecimal totalAmount) {
		this.totalAmount = totalAmount;
	}

	public boolean isFreeShippingEligible() {
		return freeShippingEligible;
	}

	public void setFreeShippingEligible(boolean freeShippingEligible) {
		this.freeShippingEligible = freeShippingEligible;
	}
}
