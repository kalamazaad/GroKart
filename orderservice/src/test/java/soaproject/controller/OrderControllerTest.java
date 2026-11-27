package soaproject.controller;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import java.time.Instant;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import soaproject.model.Order;
import soaproject.service.OrderService;

@ExtendWith(MockitoExtension.class)
class OrderControllerTest {

	private MockMvc mockMvc;

	@Mock
	private OrderService orderService;

	@InjectMocks
	private OrderController orderController;

	private Jwt mockJwt;

	@BeforeEach
	void setUp() {
		mockJwt = new Jwt(
				"mock.token",
				Instant.now(),
				Instant.now().plusSeconds(3600),
				Map.of("alg", "HS256"),
				Map.of("userId", 1L, "sub", "john@freshcart.com", "role", "CUSTOMER")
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

		mockMvc = MockMvcBuilders.standaloneSetup(orderController)
				.setCustomArgumentResolvers(jwtResolver)
				.build();
	}

	@Test
	@DisplayName("POST /orders: Places order using authenticated JWT credentials")
	void testPlaceOrder() throws Exception {
		Order placed = new Order();
		placed.setOrderId(100L);
		placed.setUserId(1L);
		placed.setTotalAmount(new BigDecimal("25.00"));
		placed.setOrderStatus("PLACED");

		Map<String, Object> resp = Map.of(
				"status", "success",
				"order", placed
		);

		when(orderService.placeOrder(eq(1L), anyList(), anyString())).thenReturn(resp);

		String json = """
				{
					"items": [
						{"productId": 1, "quantity": 2}
					]
				}
				""";

		mockMvc.perform(post("/orders")
				.header(HttpHeaders.AUTHORIZATION, "Bearer mock.token")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"))
				.andExpect(jsonPath("$.order.orderId").value(100))
				.andExpect(jsonPath("$.order.orderStatus").value("PLACED"));
	}

	@Test
	@DisplayName("GET /orders/my: Returns order history for authenticated user")
	void testGetMyOrders() throws Exception {
		Order o = new Order();
		o.setOrderId(100L);
		o.setUserId(1L);
		o.setTotalAmount(new BigDecimal("25.00"));
		o.setOrderStatus("PLACED");

		when(orderService.getOrdersForUser(1L)).thenReturn(List.of(o));

		mockMvc.perform(get("/orders/my")
				.header(HttpHeaders.AUTHORIZATION, "Bearer mock.token"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].orderId").value(100))
				.andExpect(jsonPath("$[0].userId").value(1));
	}

	@Test
	@DisplayName("GET /orders: Returns all orders across all customers")
	void testGetAllOrders() throws Exception {
		Order o = new Order();
		o.setOrderId(100L);
		o.setUserId(1L);

		when(orderService.getAllOrders()).thenReturn(List.of(o));

		mockMvc.perform(get("/orders"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].orderId").value(100));
	}

	@Test
	@DisplayName("GET /orders/{id}: Returns order by ID")
	void testGetOrderById() throws Exception {
		Order o = new Order();
		o.setOrderId(100L);
		o.setUserId(1L);

		when(orderService.getOrderById(100L)).thenReturn(o);

		mockMvc.perform(get("/orders/100"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orderId").value(100));
	}

	@Test
	@DisplayName("POST /orders/{id}/cancel: Cancels existing order")
	void testCancelOrder() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "success",
				"message", "Order 100 cancelled and stock released"
		);

		when(orderService.cancelOrder(eq(100L), anyString())).thenReturn(resp);

		mockMvc.perform(post("/orders/100/cancel")
				.header(HttpHeaders.AUTHORIZATION, "Bearer mock.token"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"))
				.andExpect(jsonPath("$.message").value("Order 100 cancelled and stock released"));
	}
}
