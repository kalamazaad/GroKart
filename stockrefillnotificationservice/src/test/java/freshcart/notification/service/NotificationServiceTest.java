package freshcart.notification.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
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

import freshcart.notification.model.StockNotification;
import freshcart.notification.model.StockSubscription;
import freshcart.notification.repository.StockNotificationRepository;
import freshcart.notification.repository.StockSubscriptionRepository;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

	@Mock
	private StockNotificationRepository notificationRepository;

	@Mock
	private StockSubscriptionRepository subscriptionRepository;

	@InjectMocks
	private NotificationService notificationService;

	private StockNotification sampleAlert;

	@BeforeEach
	void setUp() {
		sampleAlert = new StockNotification();
		sampleAlert.setNotificationId(1L);
		sampleAlert.setProductId(1L);
		sampleAlert.setProductName("Organic Milk");
		sampleAlert.setAlertType("LOW_STOCK_ALERT");
		sampleAlert.setCurrentQuantity(5);
		sampleAlert.setThresholdQuantity(10);
		sampleAlert.setStatus("TRIGGERED");
		sampleAlert.setCreatedAt(LocalDateTime.now());
	}

	@Test
	@DisplayName("Low Stock Alert: Creates new alert when none active")
	void testTriggerLowStockAlert_New() {
		when(notificationRepository.findTopByProductIdAndStatusInOrderByCreatedAtDesc(eq(1L), anyList()))
				.thenReturn(Optional.empty());
		when(notificationRepository.save(any(StockNotification.class))).thenAnswer(i -> {
			StockNotification n = i.getArgument(0);
			n.setNotificationId(10L);
			return n;
		});

		StockNotification created = notificationService.triggerLowStockAlert(1L, "Organic Milk", 4, 10);

		assertNotNull(created);
		assertEquals("LOW_STOCK_ALERT", created.getAlertType());
		assertEquals(4, created.getCurrentQuantity());
		assertEquals("TRIGGERED", created.getStatus());
		verify(notificationRepository, times(1)).save(any(StockNotification.class));
	}

	@Test
	@DisplayName("Out of Stock Alert: Alert type set to OUT_OF_STOCK when quantity is 0")
	void testTriggerLowStockAlert_OutOfStock() {
		when(notificationRepository.findTopByProductIdAndStatusInOrderByCreatedAtDesc(eq(1L), anyList()))
				.thenReturn(Optional.empty());
		when(notificationRepository.save(any(StockNotification.class))).thenAnswer(i -> i.getArgument(0));

		StockNotification created = notificationService.triggerLowStockAlert(1L, "Organic Milk", 0, 10);

		assertNotNull(created);
		assertEquals("OUT_OF_STOCK", created.getAlertType());
		assertTrue(created.getMessage().contains("OUT OF STOCK"));
	}

	@Test
	@DisplayName("Replenished: Resolves active alerts and notifies waiting subscribers")
	void testTriggerStockReplenished() {
		StockSubscription sub = new StockSubscription();
		sub.setSubscriptionId(100L);
		sub.setProductId(1L);
		sub.setStatus("PENDING");

		when(notificationRepository.findByProductIdAndStatus(1L, "TRIGGERED")).thenReturn(new ArrayList<>(List.of(sampleAlert)));
		when(notificationRepository.findByProductIdAndStatus(1L, "ACKNOWLEDGED")).thenReturn(new ArrayList<>());
		when(subscriptionRepository.findByProductIdAndStatus(1L, "PENDING")).thenReturn(new ArrayList<>(List.of(sub)));

		Map<String, Object> result = notificationService.triggerStockReplenished(1L, 100);

		assertNotNull(result);
		assertEquals("success", result.get("status"));
		assertEquals(1, result.get("alertsResolved"));
		assertEquals(1, result.get("subscribersNotified"));

		assertEquals("RESOLVED", sampleAlert.getStatus());
		assertEquals("NOTIFIED", sub.getStatus());
		verify(notificationRepository, atLeastOnce()).save(any(StockNotification.class));
		verify(subscriptionRepository, times(1)).save(sub);
	}

	@Test
	@DisplayName("Acknowledge: Changes alert status to ACKNOWLEDGED")
	void testAcknowledgeNotification_Success() {
		when(notificationRepository.findById(1L)).thenReturn(Optional.of(sampleAlert));
		when(notificationRepository.save(any(StockNotification.class))).thenAnswer(i -> i.getArgument(0));

		Object res = notificationService.acknowledgeNotification(1L);
		assertTrue(res instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) res;
		assertEquals("success", map.get("status"));
		assertEquals("ACKNOWLEDGED", sampleAlert.getStatus());
	}

	@Test
	@DisplayName("Subscribe: Customer subscribes to back-in-stock alerts")
	void testSubscribeToRefill_Success() {
		when(subscriptionRepository.existsByProductIdAndUserIdAndStatus(1L, 42L, "PENDING")).thenReturn(false);
		when(subscriptionRepository.save(any(StockSubscription.class))).thenAnswer(i -> {
			StockSubscription s = i.getArgument(0);
			s.setSubscriptionId(101L);
			return s;
		});

		Object res = notificationService.subscribeToRefill(1L, 42L, "alex@freshcart.com");
		assertTrue(res instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) res;
		assertEquals("success", map.get("status"));
		verify(subscriptionRepository, times(1)).save(any(StockSubscription.class));
	}
}
