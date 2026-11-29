package soaproject.client;

import java.util.Map;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

/**
 * Cart -> Product inter-service client.
 * Calls Product Service via Eureka load-balanced service discovery.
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
		if (bearerToken != null && !bearerToken.isBlank()) {
			headers.set(HttpHeaders.AUTHORIZATION, bearerToken);
		}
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
			return null;
		}
	}
}
