package soaproject.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import soaproject.service.OrderService;

@RestController
@RequestMapping("/orders")
public class OrderController {

	private final OrderService orderService;

	public OrderController(OrderService orderService) {
		this.orderService = orderService;
	}

	// { "items": [ {"productId": 1, "quantity": 2}, {"productId": 3, "quantity": 1} ] }
	// userId is taken from the caller's JWT, never trusted from the body.
	@PostMapping
	@SuppressWarnings("unchecked")
	public Object placeOrder(@RequestBody Map<String, Object> body,
			@AuthenticationPrincipal Jwt jwt,
			@RequestHeader(HttpHeaders.AUTHORIZATION) String authHeader) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		List<Map<String, Object>> items = (List<Map<String, Object>>) body.get("items");
		return orderService.placeOrder(userId, items, authHeader);
	}

	// ADMIN view - every order across every customer
	@GetMapping
	public Object getAllOrders() {
		return orderService.getAllOrders();
	}

	// The calling customer's own order history
	@GetMapping("/my")
	public Object getMyOrders(@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return orderService.getOrdersForUser(userId);
	}

	@GetMapping("/{id}")
	public Object getOrderById(@PathVariable Long id) {
		return orderService.getOrderById(id);
	}

	@PostMapping("/{id}/cancel")
	public Object cancelOrder(@PathVariable Long id, @RequestHeader(HttpHeaders.AUTHORIZATION) String authHeader) {
		return orderService.cancelOrder(id, authHeader);
	}

	@DeleteMapping("/{id}")
	public Object deleteOrder(@PathVariable Long id) {
		return orderService.deleteOrder(id);
	}
}
