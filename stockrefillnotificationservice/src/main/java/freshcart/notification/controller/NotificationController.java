package freshcart.notification.controller;

import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import freshcart.notification.service.NotificationService;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

	private final NotificationService notificationService;

	public NotificationController(NotificationService notificationService) {
		this.notificationService = notificationService;
	}

	/**
	 * Called by Inventory Service when stock level drops below threshold.
	 */
	@PostMapping("/trigger-low-stock")
	public Object triggerLowStockAlert(@RequestBody Map<String, Object> body) {
		Long productId = Long.valueOf(body.get("productId").toString());
		Integer currentQuantity = Integer.valueOf(body.get("currentQuantity").toString());
		String productName = body.containsKey("productName") ? body.get("productName").toString() : null;
		Integer threshold = body.containsKey("threshold") ? Integer.valueOf(body.get("threshold").toString()) : 10;

		return notificationService.triggerLowStockAlert(productId, productName, currentQuantity, threshold);
	}

	/**
	 * Called by Inventory Service when inventory is restocked.
	 */
	@PostMapping("/trigger-restocked")
	public Object triggerStockReplenished(@RequestBody Map<String, Object> body) {
		Long productId = Long.valueOf(body.get("productId").toString());
		Integer newQuantity = Integer.valueOf(body.get("newQuantity").toString());

		return notificationService.triggerStockReplenished(productId, newQuantity);
	}

	/**
	 * ADMIN: View all notification and refill logs.
	 */
	@GetMapping
	public Object getAllNotifications() {
		return notificationService.getAllNotifications();
	}

	/**
	 * ADMIN: View only active (unresolved) stock alerts.
	 */
	@GetMapping("/active")
	public Object getActiveNotifications() {
		return notificationService.getActiveNotifications();
	}

	/**
	 * ADMIN: Acknowledge an alert and initiate refill purchase order.
	 */
	@PutMapping("/{id}/acknowledge")
	public Object acknowledgeNotification(@PathVariable Long id) {
		return notificationService.acknowledgeNotification(id);
	}

	/**
	 * ADMIN: Delete a notification record.
	 */
	@DeleteMapping("/{id}")
	public Object deleteNotification(@PathVariable Long id) {
		return notificationService.deleteNotification(id);
	}

	/**
	 * CUSTOMER: Subscribe to get notified when an out-of-stock product is refilled.
	 */
	@PostMapping("/subscribe")
	public Object subscribeToRefill(@RequestBody Map<String, Object> body, @AuthenticationPrincipal Jwt jwt) {
		Long productId = Long.valueOf(body.get("productId").toString());
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		String email = jwt.getSubject();

		return notificationService.subscribeToRefill(productId, userId, email);
	}

	/**
	 * CUSTOMER: View active refill subscriptions for the authenticated user.
	 */
	@GetMapping("/subscriptions/my")
	public Object getMySubscriptions(@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return notificationService.getUserSubscriptions(userId);
	}
}
