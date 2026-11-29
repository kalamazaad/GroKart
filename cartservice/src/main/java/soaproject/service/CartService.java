package soaproject.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import soaproject.client.ProductClient;
import soaproject.dto.AddToCartRequest;
import soaproject.dto.CartSummaryDto;
import soaproject.model.CartItem;
import soaproject.repository.CartItemRepository;

@Service
public class CartService {

	private final CartItemRepository cartItemRepository;
	private final ProductClient productClient;

	public CartService(CartItemRepository cartItemRepository, ProductClient productClient) {
		this.cartItemRepository = cartItemRepository;
		this.productClient = productClient;
	}

	@Transactional(readOnly = true)
	public CartSummaryDto getCart(Long userId) {
		List<CartItem> items = cartItemRepository.findByUserIdOrderByUpdatedAtDesc(userId);
		return new CartSummaryDto(items);
	}

	@Transactional
	public CartSummaryDto addItem(Long userId, String email, AddToCartRequest req, String bearerToken) {
		Long productId = req.getProductId();
		int quantity = req.getQuantity() != null && req.getQuantity() > 0 ? req.getQuantity() : 1;

		Optional<CartItem> existing = cartItemRepository.findByUserIdAndProductId(userId, productId);
		if (existing.isPresent()) {
			CartItem item = existing.get();
			item.setQuantity(item.getQuantity() + quantity);
			cartItemRepository.save(item);
		} else {
			String name = req.getProductName();
			BigDecimal price = req.getPrice();
			String category = req.getCategory();

			// Fallback: If product details were not passed in payload, query Product Service
			if (name == null || price == null) {
				Map<String, Object> product = productClient.getProduct(productId, bearerToken);
				if (product != null && product.containsKey("name")) {
					name = product.get("name").toString();
					price = new BigDecimal(product.get("price").toString());
					category = product.containsKey("category") ? product.get("category").toString() : "General";
				} else {
					name = (name != null) ? name : "Product #" + productId;
					price = (price != null) ? price : BigDecimal.valueOf(10.00);
					category = (category != null) ? category : "General";
				}
			}

			CartItem item = new CartItem(userId, email, productId, name, price, quantity, category);
			cartItemRepository.save(item);
		}

		return getCart(userId);
	}

	@Transactional
	public CartSummaryDto updateItemQuantity(Long userId, Long productId, int quantity) {
		Optional<CartItem> existing = cartItemRepository.findByUserIdAndProductId(userId, productId);
		if (existing.isPresent()) {
			CartItem item = existing.get();
			if (quantity <= 0) {
				cartItemRepository.delete(item);
			} else {
				item.setQuantity(quantity);
				cartItemRepository.save(item);
			}
		}
		return getCart(userId);
	}

	@Transactional
	public CartSummaryDto removeItem(Long userId, Long productId) {
		cartItemRepository.deleteByUserIdAndProductId(userId, productId);
		return getCart(userId);
	}

	@Transactional
	public void clearCart(Long userId) {
		cartItemRepository.deleteByUserId(userId);
	}

	@Transactional
	public CartSummaryDto syncCart(Long userId, String email, List<AddToCartRequest> items, String bearerToken) {
		if (items != null) {
			for (AddToCartRequest item : items) {
				if (item.getProductId() != null) {
					addItem(userId, email, item, bearerToken);
				}
			}
		}
		return getCart(userId);
	}
}
