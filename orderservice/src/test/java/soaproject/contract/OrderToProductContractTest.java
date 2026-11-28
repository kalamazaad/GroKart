package soaproject.contract;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import soaproject.client.ProductClient;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

@DisplayName("Contract Test: Order Service -> Product Service API Contract")
class OrderToProductContractTest {

    private RestTemplate restTemplate;
    private MockRestServiceServer mockServer;
    private ProductClient productClient;

    @BeforeEach
    void setUp() {
        restTemplate = new RestTemplate();
        mockServer = MockRestServiceServer.createServer(restTemplate);
        productClient = new ProductClient(restTemplate);
    }

    @Test
    @DisplayName("Contract: GET /products/{id} produces expected product JSON contract")
    void shouldHonorGetProductContract() {
        String expectedContractJson = """
            {
                "id": 101,
                "name": "Organic Honey",
                "price": 12.50,
                "category": "Groceries",
                "stock": 40
            }
            """;

        mockServer.expect(requestTo("http://productservice/products/101"))
                .andExpect(method(HttpMethod.GET))
                .andExpect(header("Authorization", "Bearer test-jwt-token"))
                .andRespond(withSuccess(expectedContractJson, MediaType.APPLICATION_JSON));

        Map<String, Object> result = productClient.getProduct(101L, "Bearer test-jwt-token");

        mockServer.verify();

        assertThat(result).isNotNull();
        assertThat(result.get("id")).isEqualTo(101);
        assertThat(result.get("name")).isEqualTo("Organic Honey");
        assertThat(result.get("price")).isEqualTo(12.50);
        assertThat(result.get("category")).isEqualTo("Groceries");
    }

    @Test
    @DisplayName("Contract: Product Service returns 404 when product is not found")
    void shouldHandleProductNotFoundContract() {
        mockServer.expect(requestTo("http://productservice/products/999"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withResourceNotFound());

        Map<String, Object> result = productClient.getProduct(999L, "Bearer test-jwt-token");

        mockServer.verify();

        assertThat(result).isNotNull();
        assertThat(result.get("status")).isEqualTo("error");
        assertThat(result.get("message").toString()).contains("404");
    }
}
