package soaproject.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import soaproject.client.InventoryClient;
import soaproject.client.ProductClient;
import soaproject.model.Order;
import soaproject.model.OrderItem;
import soaproject.repository.OrderRepository;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

	@Mock
	private OrderRepository orderRepository;

	@Mock
	private ProductClient productClient;

	@Mock
	private InventoryClient inventoryClient;

	@InjectMocks
	private OrderService orderService;

	private final String token = "Bearer sample.jwt.token";

	@BeforeEach
	void setUp() {
	}

	@Test
	@DisplayName("placeOrder: Successful checkout creates PLACED order and decrements inventory")
	void testPlaceOrder_Success() {
		Long userId = 1L;
		List<Map<String, Object>> items = List.of(
				Map.of("productId", 1L, "quantity", 2)
		);

		Map<String, Object> productMock = Map.of(
				"productId", 1L,
				"name", "Organic Milk",
				"price", 4.00
		);
		when(productClient.getProduct(1L, token)).thenReturn(productMock);

		Map<String, Object> inventoryMock = Map.of(
				"productId", 1L,
				"availableQuantity", 50
		);
		when(inventoryClient.getInventory(1L, token)).thenReturn(inventoryMock);
		when(inventoryClient.reserve(1L, 2, token)).thenReturn(Map.of("status", "success"));

		when(orderRepository.save(any(Order.class))).thenAnswer(i -> {
			Order o = i.getArgument(0);
			o.setOrderId(100L);
			return o;
		});

		Object result = orderService.placeOrder(userId, items, token);

		assertNotNull(result);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("success", map.get("status"));

		Order placed = (Order) map.get("order");
		assertEquals("PLACED", placed.getOrderStatus());
		assertEquals(0, new BigDecimal("8.00").compareTo(placed.getTotalAmount()));
		assertEquals(1, placed.getItems().size());

		verify(inventoryClient, times(1)).reserve(1L, 2, token);
	}

	@Test
	@DisplayName("placeOrder: Fails when product not found in Product Service")
	void testPlaceOrder_ProductNotFound() {
		Long userId = 1L;
		List<Map<String, Object>> items = List.of(
				Map.of("productId", 999L, "quantity", 1)
		);

		when(productClient.getProduct(999L, token)).thenReturn(Map.of("status", "error", "message", "Product 999 not found"));
		when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

		Object result = orderService.placeOrder(userId, items, token);

		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertTrue(map.get("message").toString().contains("Product 999 not found"));

		Order order = (Order) map.get("order");
		assertEquals("FAILED", order.getOrderStatus());

		verify(inventoryClient, never()).reserve(anyLong(), anyInt(), anyString());
	}

	@Test
	@DisplayName("placeOrder: Fails when inventory stock is insufficient")
	void testPlaceOrder_InsufficientStock() {
		Long userId = 1L;
		List<Map<String, Object>> items = List.of(
				Map.of("productId", 1L, "quantity", 100)
		);

		when(productClient.getProduct(1L, token)).thenReturn(Map.of("productId", 1L, "price", 4.00));
		when(inventoryClient.getInventory(1L, token)).thenReturn(Map.of("availableQuantity", 10));
		when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

		Object result = orderService.placeOrder(userId, items, token);

		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertTrue(map.get("message").toString().contains("Insufficient stock"));

		Order order = (Order) map.get("order");
		assertEquals("FAILED", order.getOrderStatus());

		verify(inventoryClient, never()).reserve(anyLong(), anyInt(), anyString());
	}

	@Test
	@DisplayName("placeOrder: Multi-item rollback occurs if reservation fails midway")
	void testPlaceOrder_RollbackOnPartialFailure() {
		Long userId = 1L;
		List<Map<String, Object>> items = List.of(
				Map.of("productId", 1L, "quantity", 2),
				Map.of("productId", 2L, "quantity", 1)
		);

		when(productClient.getProduct(1L, token)).thenReturn(Map.of("productId", 1L, "price", 4.00));
		when(productClient.getProduct(2L, token)).thenReturn(Map.of("productId", 2L, "price", 5.00));
		when(inventoryClient.getInventory(1L, token)).thenReturn(Map.of("availableQuantity", 10));
		when(inventoryClient.getInventory(2L, token)).thenReturn(Map.of("availableQuantity", 10));

		// First item reserves successfully, second item fails
		when(inventoryClient.reserve(1L, 2, token)).thenReturn(Map.of("status", "success"));
		when(inventoryClient.reserve(2L, 1, token)).thenReturn(Map.of("status", "error", "message", "Stock changed"));
		when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

		Object result = orderService.placeOrder(userId, items, token);

		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));

		// Must rollback item 1!
		verify(inventoryClient, times(1)).release(1L, 2, token);
	}

	@Test
	@DisplayName("cancelOrder: Cancels PLACED order and releases stock back to Inventory")
	void testCancelOrder_Success() {
		Order order = new Order();
		order.setOrderId(10L);
		order.setOrderStatus("PLACED");

		OrderItem item = new OrderItem();
		item.setProductId(1L);
		item.setQuantity(3);
		order.setItems(List.of(item));

		when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
		when(inventoryClient.release(1L, 3, token)).thenReturn(Map.of("status", "success"));
		when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

		Object result = orderService.cancelOrder(10L, token);

		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("success", map.get("status"));
		assertEquals("CANCELLED", order.getOrderStatus());

		verify(inventoryClient, times(1)).release(1L, 3, token);
	}

	@Test
	@DisplayName("cancelOrder: Cannot cancel order that is already CANCELLED or FAILED")
	void testCancelOrder_InvalidState() {
		Order order = new Order();
		order.setOrderId(10L);
		order.setOrderStatus("CANCELLED");

		when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

		Object result = orderService.cancelOrder(10L, token);

		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertTrue(map.get("message").toString().contains("Only PLACED orders can be cancelled"));
		verify(inventoryClient, never()).release(anyLong(), anyInt(), anyString());
	}

	@Test
	@DisplayName("cancelOrder: Returns error when order is not found")
	void testCancelOrder_NotFound() {
		when(orderRepository.findById(999L)).thenReturn(Optional.empty());

		Object result = orderService.cancelOrder(999L, token);

		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Order 999 not found", map.get("message"));
	}

	@Test
	@DisplayName("getOrdersForUser: Retrieves orders for specific user")
	void testGetOrdersForUser() {
		Order o = new Order();
		o.setOrderId(1L);
		o.setUserId(42L);

		when(orderRepository.findByUserId(42L)).thenReturn(List.of(o));

		List<Order> orders = orderService.getOrdersForUser(42L);
		assertEquals(1, orders.size());
		assertEquals(42L, orders.get(0).getUserId());
	}
}
