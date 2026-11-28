package soaproject.contract;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import soaproject.client.InventoryClient;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

@DisplayName("Contract Test: Order Service -> Inventory Service API Contract")
class OrderToInventoryContractTest {

    private RestTemplate restTemplate;
    private MockRestServiceServer mockServer;
    private InventoryClient inventoryClient;

    @BeforeEach
    void setUp() {
        restTemplate = new RestTemplate();
        mockServer = MockRestServiceServer.createServer(restTemplate);
        inventoryClient = new InventoryClient(restTemplate);
    }

    @Test
    @DisplayName("Contract: GET /inventory/{productId} returns inventory balance contract")
    void shouldHonorGetInventoryContract() {
        String jsonResponse = """
            {
                "id": 1,
                "productId": 101,
                "quantity": 25,
                "lowStockThreshold": 5
            }
            """;

        mockServer.expect(requestTo("http://inventoryservice/inventory/101"))
                .andExpect(method(HttpMethod.GET))
                .andExpect(header("Authorization", "Bearer test-jwt-token"))
                .andRespond(withSuccess(jsonResponse, MediaType.APPLICATION_JSON));

        Map<String, Object> response = inventoryClient.getInventory(101L, "Bearer test-jwt-token");

        mockServer.verify();
        assertThat(response).isNotNull();
        assertThat(response.get("productId")).isEqualTo(101);
        assertThat(response.get("quantity")).isEqualTo(25);
    }

    @Test
    @DisplayName("Contract: POST /inventory/reserve deducts inventory and confirms reservation")
    void shouldHonorReserveInventoryContract() {
        String jsonResponse = """
            {
                "status": "success",
                "message": "Reserved 3 units for product 101",
                "remainingQuantity": 22
            }
            """;

        mockServer.expect(requestTo("http://inventoryservice/inventory/101/reserve"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer test-jwt-token"))
                .andExpect(jsonPath("$.quantity").value(3))
                .andRespond(withSuccess(jsonResponse, MediaType.APPLICATION_JSON));

        Map<String, Object> response = inventoryClient.reserve(101L, 3, "Bearer test-jwt-token");

        mockServer.verify();
        assertThat(response).isNotNull();
        assertThat(response.get("status")).isEqualTo("success");
        assertThat(response.get("remainingQuantity")).isEqualTo(22);
    }
}
