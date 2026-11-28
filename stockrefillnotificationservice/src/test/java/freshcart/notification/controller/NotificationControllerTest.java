package freshcart.notification.controller;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import freshcart.notification.model.StockNotification;
import freshcart.notification.service.NotificationService;

@ExtendWith(MockitoExtension.class)
class NotificationControllerTest {

	private MockMvc mockMvc;

	@Mock
	private NotificationService notificationService;

	@InjectMocks
	private NotificationController notificationController;

	private Jwt mockJwt;

	@BeforeEach
	void setUp() {
		mockJwt = new Jwt(
				"mock.token",
				Instant.now(),
				Instant.now().plusSeconds(3600),
				Map.of("alg", "HS256"),
				Map.of("userId", 42L, "sub", "customer@freshcart.com", "role", "CUSTOMER")
		);

		HandlerMethodArgumentResolver jwtResolver = new HandlerMethodArgumentResolver() {
			@Override
			public boolean supportsParameter(MethodParameter parameter) {
				return parameter.getParameterType().equals(Jwt.class);
			}

			@Override
			public Object resolveArgument(MethodParameter parameter,
					ModelAndViewContainer mavContainer,
					NativeWebRequest webRequest,
					WebDataBinderFactory binderFactory) {
				return mockJwt;
			}
		};

		mockMvc = MockMvcBuilders.standaloneSetup(notificationController)
				.setCustomArgumentResolvers(jwtResolver)
				.build();
	}

	@Test
	@DisplayName("POST /notifications/trigger-low-stock: Creates alert")
	void testTriggerLowStock() throws Exception {
		StockNotification notif = new StockNotification();
		notif.setNotificationId(1L);
		notif.setProductId(1L);
		notif.setAlertType("LOW_STOCK_ALERT");
		notif.setCurrentQuantity(5);
		notif.setStatus("TRIGGERED");
		notif.setCreatedAt(LocalDateTime.now());

		when(notificationService.triggerLowStockAlert(eq(1L), any(), eq(5), anyInt())).thenReturn(notif);

		String json = """
				{
					"productId": 1,
					"currentQuantity": 5,
					"threshold": 10
				}
				""";

		mockMvc.perform(post("/notifications/trigger-low-stock")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.notificationId").value(1))
				.andExpect(jsonPath("$.alertType").value("LOW_STOCK_ALERT"));
	}

	@Test
	@DisplayName("POST /notifications/trigger-restocked: Replenishes stock and resolves alerts")
	void testTriggerRestocked() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "success",
				"productId", 1,
				"newQuantity", 100,
				"alertsResolved", 1,
				"subscribersNotified", 2
		);
		when(notificationService.triggerStockReplenished(1L, 100)).thenReturn(resp);

		String json = """
				{
					"productId": 1,
					"newQuantity": 100
				}
				""";

		mockMvc.perform(post("/notifications/trigger-restocked")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"))
				.andExpect(jsonPath("$.subscribersNotified").value(2));
	}

	@Test
	@DisplayName("GET /notifications: Lists all notifications")
	void testGetAllNotifications() throws Exception {
		StockNotification notif = new StockNotification();
		notif.setNotificationId(1L);
		notif.setProductId(1L);
		notif.setAlertType("LOW_STOCK_ALERT");

		when(notificationService.getAllNotifications()).thenReturn(List.of(notif));

		mockMvc.perform(get("/notifications"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].notificationId").value(1));
	}

	@Test
	@DisplayName("POST /notifications/subscribe: Subscribes user to product refill")
	void testSubscribe() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "success",
				"message", "Subscribed successfully"
		);
		when(notificationService.subscribeToRefill(eq(1L), eq(42L), anyString())).thenReturn(resp);

		String json = """
				{
					"productId": 1
				}
				""";

		mockMvc.perform(post("/notifications/subscribe")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"));
	}
}
