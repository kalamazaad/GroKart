package soaproject.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import soaproject.dto.AddToCartRequest;
import soaproject.dto.CartSummaryDto;
import soaproject.dto.UpdateQuantityRequest;
import soaproject.service.CartService;

@RestController
@RequestMapping("/cart")
public class CartController {

	private final CartService cartService;

	public CartController(CartService cartService) {
		this.cartService = cartService;
	}

	private Long extractUserId(Jwt jwt) {
		if (jwt != null && jwt.hasClaim("userId")) {
			return Long.valueOf(jwt.getClaim("userId").toString());
		}
		return 1L; // Fallback demo ID
	}

	private String extractEmail(Jwt jwt) {
		if (jwt != null) {
			return jwt.getSubject();
		}
		return "guest@grokart.com";
	}

	/**
	 * GET /cart - Retrieve user's current shopping cart summary.
	 */
	@GetMapping
	public ResponseEntity<CartSummaryDto> getCart(@AuthenticationPrincipal Jwt jwt) {
		Long userId = extractUserId(jwt);
		return ResponseEntity.ok(cartService.getCart(userId));
	}

	/**
	 * POST /cart/items - Add an item to the shopping cart.
	 */
	@PostMapping("/items")
	public ResponseEntity<CartSummaryDto> addItem(
			@AuthenticationPrincipal Jwt jwt,
			@RequestHeader(value = "Authorization", required = false) String token,
			@RequestBody AddToCartRequest request
	) {
		Long userId = extractUserId(jwt);
		String email = extractEmail(jwt);
		return ResponseEntity.ok(cartService.addItem(userId, email, request, token));
	}

	/**
	 * PUT /cart/items/{productId} - Update item quantity in the cart.
	 */
	@PutMapping("/items/{productId}")
	public ResponseEntity<CartSummaryDto> updateQuantity(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long productId,
			@RequestBody UpdateQuantityRequest request
	) {
		Long userId = extractUserId(jwt);
		int qty = (request != null && request.getQuantity() != null) ? request.getQuantity() : 1;
		return ResponseEntity.ok(cartService.updateItemQuantity(userId, productId, qty));
	}

	/**
	 * DELETE /cart/items/{productId} - Remove an item from the cart.
	 */
	@DeleteMapping("/items/{productId}")
	public ResponseEntity<CartSummaryDto> removeItem(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long productId
	) {
		Long userId = extractUserId(jwt);
		return ResponseEntity.ok(cartService.removeItem(userId, productId));
	}

	/**
	 * DELETE /cart - Clear user's entire cart (invoked after order placement).
	 */
	@DeleteMapping
	public ResponseEntity<Void> clearCart(@AuthenticationPrincipal Jwt jwt) {
		Long userId = extractUserId(jwt);
		cartService.clearCart(userId);
		return ResponseEntity.noContent().build();
	}

	/**
	 * POST /cart/sync - Synchronize guest / local items into persistent user cart.
	 */
	@PostMapping("/sync")
	public ResponseEntity<CartSummaryDto> syncCart(
			@AuthenticationPrincipal Jwt jwt,
			@RequestHeader(value = "Authorization", required = false) String token,
			@RequestBody List<AddToCartRequest> items
	) {
		Long userId = extractUserId(jwt);
		String email = extractEmail(jwt);
		return ResponseEntity.ok(cartService.syncCart(userId, email, items, token));
	}
}
