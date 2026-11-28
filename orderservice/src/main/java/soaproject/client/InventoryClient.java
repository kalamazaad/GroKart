package soaproject.client;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

/**
 * Order -> Inventory inter-service calls: checking stock, reserving it
 * during checkout, and releasing it if an order is later cancelled. All
 * load-balanced via the "inventoryservice" logical name.
 */
@Component
public class InventoryClient {

	private static final String INVENTORY_BASE_URL = "http://inventoryservice/inventory";

	private final RestTemplate restTemplate;

	public InventoryClient(RestTemplate restTemplate) {
		this.restTemplate = restTemplate;
	}

	@SuppressWarnings("unchecked")
	public Map<String, Object> getInventory(Long productId, String bearerToken) {
		HttpHeaders headers = new HttpHeaders();
		headers.set(HttpHeaders.AUTHORIZATION, bearerToken);
		HttpEntity<Void> request = new HttpEntity<>(headers);

		try {
			var response = restTemplate.exchange(
					INVENTORY_BASE_URL + "/{productId}",
					HttpMethod.GET,
					request,
					Map.class,
					productId
			);
			return (Map<String, Object>) response.getBody();
		} catch (Exception e) {
			return Map.of("status", "error", "message", "Inventory Service unreachable: " + e.getMessage());
		}
	}

	@SuppressWarnings("unchecked")
	public Map<String, Object> reserve(Long productId, Integer quantity, String bearerToken) {
		return post(INVENTORY_BASE_URL + "/{productId}/reserve", productId, quantity, bearerToken);
	}

	@SuppressWarnings("unchecked")
	public Map<String, Object> release(Long productId, Integer quantity, String bearerToken) {
		return post(INVENTORY_BASE_URL + "/{productId}/release", productId, quantity, bearerToken);
	}

	@SuppressWarnings("unchecked")
	private Map<String, Object> post(String url, Long productId, Integer quantity, String bearerToken) {
		HttpHeaders headers = new HttpHeaders();
		headers.set(HttpHeaders.AUTHORIZATION, bearerToken);
		headers.setContentType(MediaType.APPLICATION_JSON);

		Map<String, Object> body = new HashMap<>();
		body.put("quantity", quantity);

		HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

		try {
			var response = restTemplate.postForEntity(url, request, Map.class, productId);
			return (Map<String, Object>) response.getBody();
		} catch (Exception e) {
			return Map.of("status", "error", "message", "Inventory Service unreachable: " + e.getMessage());
		}
	}
}
