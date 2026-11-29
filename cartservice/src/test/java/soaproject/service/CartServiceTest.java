package soaproject.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import soaproject.client.ProductClient;
import soaproject.dto.AddToCartRequest;
import soaproject.dto.CartSummaryDto;
import soaproject.model.CartItem;
import soaproject.repository.CartItemRepository;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

	@Mock
	private CartItemRepository cartItemRepository;

	@Mock
	private ProductClient productClient;

	@InjectMocks
	private CartService cartService;

	private CartItem sampleItem;

	@BeforeEach
	void setUp() {
		sampleItem = new CartItem(1L, "customer@grokart.com", 7L, "MacBook Pro 14 M3 Chip", BigDecimal.valueOf(1599.00), 1, "Electronics");
	}

	@Test
	void testGetCart_CalculatesFreeShippingWhenAbove50() {
		when(cartItemRepository.findByUserIdOrderByUpdatedAtDesc(1L))
				.thenReturn(List.of(sampleItem));

		CartSummaryDto summary = cartService.getCart(1L);

		assertNotNull(summary);
		assertEquals(1, summary.getTotalItems());
		assertEquals(BigDecimal.valueOf(1599.00).setScale(2), summary.getSubtotal());
		assertTrue(summary.isFreeShippingEligible());
		assertEquals(BigDecimal.ZERO.setScale(2), summary.getShippingFee());
		assertEquals(BigDecimal.valueOf(1599.00).setScale(2), summary.getTotalAmount());
	}

	@Test
	void testGetCart_AddsShippingWhenBelow50() {
		CartItem smallItem = new CartItem(1L, "customer@grokart.com", 12L, "Artisan Bread", BigDecimal.valueOf(15.00), 1, "Bakery");
		when(cartItemRepository.findByUserIdOrderByUpdatedAtDesc(1L))
				.thenReturn(List.of(smallItem));

		CartSummaryDto summary = cartService.getCart(1L);

		assertEquals(1, summary.getTotalItems());
		assertEquals(BigDecimal.valueOf(15.00).setScale(2), summary.getSubtotal());
		assertFalse(summary.isFreeShippingEligible());
		assertEquals(BigDecimal.valueOf(5.00).setScale(2), summary.getShippingFee());
		assertEquals(BigDecimal.valueOf(20.00).setScale(2), summary.getTotalAmount());
	}

	@Test
	void testAddItem_NewItem_SavesCartItem() {
		AddToCartRequest req = new AddToCartRequest(7L, 2, "MacBook Pro 14 M3 Chip", BigDecimal.valueOf(1599.00), "Electronics");
		when(cartItemRepository.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.empty());
		when(cartItemRepository.findByUserIdOrderByUpdatedAtDesc(1L)).thenReturn(List.of(sampleItem));

		CartSummaryDto result = cartService.addItem(1L, "customer@grokart.com", req, "Bearer token");

		assertNotNull(result);
		verify(cartItemRepository, times(1)).save(any(CartItem.class));
	}

	@Test
	void testAddItem_ExistingItem_IncrementsQuantity() {
		AddToCartRequest req = new AddToCartRequest(7L, 2, "MacBook Pro 14 M3 Chip", BigDecimal.valueOf(1599.00), "Electronics");
		when(cartItemRepository.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.of(sampleItem));
		when(cartItemRepository.findByUserIdOrderByUpdatedAtDesc(1L)).thenReturn(List.of(sampleItem));

		cartService.addItem(1L, "customer@grokart.com", req, "Bearer token");

		assertEquals(3, sampleItem.getQuantity());
		verify(cartItemRepository, times(1)).save(sampleItem);
	}

	@Test
	void testUpdateItemQuantity_DeletesWhenZeroOrNegative() {
		when(cartItemRepository.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.of(sampleItem));
		when(cartItemRepository.findByUserIdOrderByUpdatedAtDesc(1L)).thenReturn(List.of());

		cartService.updateItemQuantity(1L, 7L, 0);

		verify(cartItemRepository, times(1)).delete(sampleItem);
	}

	@Test
	void testRemoveItem_DeletesItem() {
		when(cartItemRepository.findByUserIdOrderByUpdatedAtDesc(1L)).thenReturn(List.of());

		cartService.removeItem(1L, 7L);

		verify(cartItemRepository, times(1)).deleteByUserIdAndProductId(1L, 7L);
	}

	@Test
	void testClearCart_DeletesAllForUser() {
		cartService.clearCart(1L);

		verify(cartItemRepository, times(1)).deleteByUserId(1L);
	}
}
