package soaproject.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import soaproject.client.InventoryClient;
import soaproject.client.ProductClient;
import soaproject.model.Order;
import soaproject.model.OrderItem;
import soaproject.repository.OrderRepository;

@Service
public class OrderService {

	private final OrderRepository orderRepository;
	private final ProductClient productClient;
	private final InventoryClient inventoryClient;

	public OrderService(OrderRepository orderRepository, ProductClient productClient, InventoryClient inventoryClient) {
		this.orderRepository = orderRepository;
		this.productClient = productClient;
		this.inventoryClient = inventoryClient;
	}

	/**
	 * Cart checkout workflow. For every line item this:
	 *   1. Calls Product Service to price it and confirm it exists.
	 *   2. Calls Inventory Service to confirm there's enough stock.
	 * Only once EVERY line clears both checks does it call Inventory
	 * Service again to actually reserve (decrement) the stock and save
	 * the order as PLACED - so a single out-of-stock item fails the whole
	 * order instead of leaving a half-decremented inventory behind.
	 */
	public Object placeOrder(Long userId, List<Map<String, Object>> requestedItems, String bearerToken) {
		List<OrderItem> items = new ArrayList<>();
		BigDecimal total = BigDecimal.ZERO;

		for (Map<String, Object> line : requestedItems) {
			Long productId = Long.valueOf(line.get("productId").toString());
			Integer quantity = Integer.valueOf(line.get("quantity").toString());

			Map<String, Object> product = productClient.getProduct(productId, bearerToken);
			if (product == null || "error".equals(product.get("status"))) {
				return failedOrder(userId, "Product " + productId + " not found: " + product);
			}

			Map<String, Object> inventory = inventoryClient.getInventory(productId, bearerToken);
			if (inventory == null || "error".equals(inventory.get("status"))) {
				return failedOrder(userId, "No inventory record for product " + productId + ": " + inventory);
			}

			int available = Integer.parseInt(String.valueOf(inventory.get("availableQuantity")));
			if (available < quantity) {
				return failedOrder(userId, "Insufficient stock for product " + productId
						+ " (available: " + available + ", requested: " + quantity + ")");
			}

			BigDecimal price = new BigDecimal(String.valueOf(product.get("price")));
			OrderItem item = new OrderItem();
			item.setProductId(productId);
			item.setQuantity(quantity);
			item.setPrice(price);
			items.add(item);

			total = total.add(price.multiply(BigDecimal.valueOf(quantity)));
		}

		// All lines checked out fine - now actually reserve the stock.
		for (OrderItem item : items) {
			Map<String, Object> result = inventoryClient.reserve(item.getProductId(), item.getQuantity(), bearerToken);
			if (result == null || "error".equals(result.get("status"))) {
				// Extremely unlikely race (stock moved between check and
				// reserve) - roll back anything already reserved in this loop.
				rollbackReserved(items, item, bearerToken);
				return failedOrder(userId, "Stock changed before checkout could complete for product "
						+ item.getProductId() + ": " + result);
			}
		}

		Order order = new Order();
		order.setUserId(userId);
		order.setTotalAmount(total);
		order.setOrderStatus("PLACED");
		order.setCreatedAt(LocalDateTime.now());
		order.setItems(items);

		orderRepository.save(order);

		Map<String, Object> response = new HashMap<>();
		response.put("status", "success");
		response.put("order", order);
		return response;
	}

	private void rollbackReserved(List<OrderItem> allItems, OrderItem stopBefore, String bearerToken) {
		for (OrderItem item : allItems) {
			if (item == stopBefore) {
				break;
			}
			inventoryClient.release(item.getProductId(), item.getQuantity(), bearerToken);
		}
	}

	private Map<String, Object> failedOrder(Long userId, String reason) {
		Order order = new Order();
		order.setUserId(userId);
		order.setTotalAmount(BigDecimal.ZERO);
		order.setOrderStatus("FAILED");
		order.setCreatedAt(LocalDateTime.now());
		orderRepository.save(order);

		Map<String, Object> response = new HashMap<>();
		response.put("status", "error");
		response.put("message", reason);
		response.put("order", order);
		return response;
	}

	public List<Order> getAllOrders() {
		return orderRepository.findAll();
	}

	public List<Order> getOrdersForUser(Long userId) {
		return orderRepository.findByUserId(userId);
	}

	public Object getOrderById(Long id) {
		return orderRepository.findById(id).<Object>map(o -> o).orElseGet(() -> notFound(id));
	}

	/** Cancels a PLACED order and releases its reserved stock back to Inventory. */
	public Object cancelOrder(Long id, String bearerToken) {
		var orderOpt = orderRepository.findById(id);
		if (orderOpt.isEmpty()) {
			return notFound(id);
		}

		Order order = orderOpt.get();
		if (!"PLACED".equals(order.getOrderStatus())) {
			Map<String, Object> response = new HashMap<>();
			response.put("status", "error");
			response.put("message", "Only PLACED orders can be cancelled (current status: " + order.getOrderStatus() + ")");
			return response;
		}

		for (OrderItem item : order.getItems()) {
			inventoryClient.release(item.getProductId(), item.getQuantity(), bearerToken);
		}

		order.setOrderStatus("CANCELLED");
		orderRepository.save(order);

		Map<String, Object> response = new HashMap<>();
		response.put("status", "success");
		response.put("message", "Order " + id + " cancelled and stock released");
		response.put("order", order);
		return response;
	}

	public Object deleteOrder(Long id) {
		if (!orderRepository.existsById(id)) {
			return notFound(id);
		}
		orderRepository.deleteById(id);
		return Map.of("status", "success", "message", "Order " + id + " deleted successfully");
	}

	private Map<String, Object> notFound(Long id) {
		Map<String, Object> response = new HashMap<>();
		response.put("status", "error");
		response.put("message", "Order " + id + " not found");
		return response;
	}
}
