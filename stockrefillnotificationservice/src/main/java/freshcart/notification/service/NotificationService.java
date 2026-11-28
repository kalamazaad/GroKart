package freshcart.notification.service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;

import freshcart.notification.model.StockNotification;
import freshcart.notification.model.StockSubscription;
import freshcart.notification.repository.StockNotificationRepository;
import freshcart.notification.repository.StockSubscriptionRepository;

@Service
public class NotificationService {

	private final StockNotificationRepository notificationRepository;
	private final StockSubscriptionRepository subscriptionRepository;

	public NotificationService(StockNotificationRepository notificationRepository,
			StockSubscriptionRepository subscriptionRepository) {
		this.notificationRepository = notificationRepository;
		this.subscriptionRepository = subscriptionRepository;
	}

	/**
	 * Triggered automatically by Inventory Service when stock falls at or below threshold.
	 */
	public StockNotification triggerLowStockAlert(Long productId, String productName, Integer currentQuantity, Integer threshold) {
		int thresh = (threshold != null && threshold > 0) ? threshold : 10;
		String alertType = (currentQuantity <= 0) ? "OUT_OF_STOCK" : "LOW_STOCK_ALERT";
		String pName = (productName != null && !productName.isBlank()) ? productName : "Product #" + productId;

		String message = (currentQuantity <= 0)
				? "CRITICAL: " + pName + " (ID: " + productId + ") is OUT OF STOCK! Immediate refill required."
				: "WARNING: " + pName + " (ID: " + productId + ") stock is low: " + currentQuantity
						+ " remaining (Threshold: " + thresh + "). Refill recommended.";

		// Check if active alert already exists to prevent duplicate spam
		Optional<StockNotification> existingOpt = notificationRepository
				.findTopByProductIdAndStatusInOrderByCreatedAtDesc(productId, List.of("TRIGGERED", "ACKNOWLEDGED"));

		StockNotification alert;
		if (existingOpt.isPresent()) {
			alert = existingOpt.get();
			alert.setCurrentQuantity(currentQuantity);
			alert.setThresholdQuantity(thresh);
			alert.setAlertType(alertType);
			alert.setMessage(message);
		} else {
			alert = new StockNotification();
			alert.setProductId(productId);
			alert.setProductName(pName);
			alert.setAlertType(alertType);
			alert.setCurrentQuantity(currentQuantity);
			alert.setThresholdQuantity(thresh);
			alert.setMessage(message);
			alert.setStatus("TRIGGERED");
			alert.setCreatedAt(LocalDateTime.now());
		}

		return notificationRepository.save(alert);
	}

	/**
	 * Triggered when dark-store inventory is restocked/replenished.
	 */
	public Map<String, Object> triggerStockReplenished(Long productId, Integer newQuantity) {
		// 1. Resolve all active low-stock alerts for this product
		List<StockNotification> activeAlerts = notificationRepository
				.findByProductIdAndStatus(productId, "TRIGGERED");
		activeAlerts.addAll(notificationRepository.findByProductIdAndStatus(productId, "ACKNOWLEDGED"));

		for (StockNotification alert : activeAlerts) {
			alert.setStatus("RESOLVED");
			alert.setResolvedAt(LocalDateTime.now());
			notificationRepository.save(alert);
		}

		// 2. Notify all subscribed customers waiting for this product
		List<StockSubscription> pendingSubs = subscriptionRepository
				.findByProductIdAndStatus(productId, "PENDING");

		for (StockSubscription sub : pendingSubs) {
			sub.setStatus("NOTIFIED");
			sub.setNotifiedAt(LocalDateTime.now());
			subscriptionRepository.save(sub);
		}

		// 3. Record replenished notification audit log
		StockNotification restockLog = new StockNotification();
		restockLog.setProductId(productId);
		restockLog.setProductName("Product #" + productId);
		restockLog.setAlertType("STOCK_REPLENISHED");
		restockLog.setCurrentQuantity(newQuantity);
		restockLog.setMessage("SUCCESS: Product #" + productId + " has been replenished. Available quantity: " + newQuantity);
		restockLog.setStatus("RESOLVED");
		restockLog.setCreatedAt(LocalDateTime.now());
		restockLog.setResolvedAt(LocalDateTime.now());
		notificationRepository.save(restockLog);

		Map<String, Object> result = new HashMap<>();
		result.put("status", "success");
		result.put("productId", productId);
		result.put("newQuantity", newQuantity);
		result.put("alertsResolved", activeAlerts.size());
		result.put("subscribersNotified", pendingSubs.size());
		return result;
	}

	public List<StockNotification> getAllNotifications() {
		return notificationRepository.findAllByOrderByCreatedAtDesc();
	}

	public List<StockNotification> getActiveNotifications() {
		List<StockNotification> active = notificationRepository.findByStatus("TRIGGERED");
		active.addAll(notificationRepository.findByStatus("ACKNOWLEDGED"));
		return active;
	}

	public Object acknowledgeNotification(Long notificationId) {
		Optional<StockNotification> opt = notificationRepository.findById(notificationId);
		if (opt.isEmpty()) {
			return Map.of("status", "error", "message", "Notification #" + notificationId + " not found");
		}
		StockNotification notif = opt.get();
		notif.setStatus("ACKNOWLEDGED");
		notificationRepository.save(notif);
		return Map.of("status", "success", "message", "Notification acknowledged", "notification", notif);
	}

	public Object deleteNotification(Long id) {
		if (!notificationRepository.existsById(id)) {
			return Map.of("status", "error", "message", "Notification #" + id + " not found");
		}
		notificationRepository.deleteById(id);
		return Map.of("status", "success", "message", "Notification #" + id + " deleted successfully");
	}

	public Object subscribeToRefill(Long productId, Long userId, String userEmail) {
		if (subscriptionRepository.existsByProductIdAndUserIdAndStatus(productId, userId, "PENDING")) {
			return Map.of("status", "info", "message", "Already subscribed to refill alerts for product " + productId);
		}

		StockSubscription sub = new StockSubscription();
		sub.setProductId(productId);
		sub.setUserId(userId);
		sub.setUserEmail(userEmail);
		sub.setStatus("PENDING");
		sub.setSubscribedAt(LocalDateTime.now());
		subscriptionRepository.save(sub);

		return Map.of(
				"status", "success",
				"message", "Subscribed successfully. You will be notified when product #" + productId + " is refilled.",
				"subscription", sub
		);
	}

	public List<StockSubscription> getUserSubscriptions(Long userId) {
		return subscriptionRepository.findByUserId(userId);
	}
}
