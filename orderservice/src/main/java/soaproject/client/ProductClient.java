package soaproject.client;

import java.util.Map;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

/**
 * Order -> Product inter-service call. Uses the load-balanced logical
 * name "productservice" (resolved through Eureka) and forwards the
 * caller's bearer token so Product Service's JWT filter accepts it.
 */
@Component
public class ProductClient {

	private static final String PRODUCT_SERVICE_URL = "http://productservice/products/{id}";

	private final RestTemplate restTemplate;

	public ProductClient(RestTemplate restTemplate) {
		this.restTemplate = restTemplate;
	}

	@SuppressWarnings("unchecked")
	public Map<String, Object> getProduct(Long productId, String bearerToken) {
		HttpHeaders headers = new HttpHeaders();
		headers.set(HttpHeaders.AUTHORIZATION, bearerToken);
		HttpEntity<Void> request = new HttpEntity<>(headers);

		try {
			var response = restTemplate.exchange(
					PRODUCT_SERVICE_URL,
					HttpMethod.GET,
					request,
					Map.class,
					productId
			);
			return (Map<String, Object>) response.getBody();
		} catch (Exception e) {
			return Map.of("status", "error", "message", "Product Service unreachable: " + e.getMessage());
		}
	}
}
