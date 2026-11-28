package freshcart.inventory.contract;

import freshcart.inventory.client.NotificationClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@DisplayName("Contract Test: Inventory Service -> Notification Service API Contract")
class InventoryToNotificationContractTest {

    private RestTemplate restTemplate;
    private MockRestServiceServer mockServer;
    private NotificationClient notificationClient;

    @BeforeEach
    void setUp() {
        restTemplate = new RestTemplate();
        mockServer = MockRestServiceServer.createServer(restTemplate);
        notificationClient = new NotificationClient(restTemplate);
    }

    @Test
    @DisplayName("Contract: POST /notifications/trigger-low-stock payload schema matches contract")
    void shouldHonorTriggerLowStockContract() {
        mockServer.expect(requestTo("http://stockrefillnotificationservice/notifications/trigger-low-stock"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Content-Type", MediaType.APPLICATION_JSON_VALUE))
                .andExpect(jsonPath("$.productId").value(101))
                .andExpect(jsonPath("$.currentQuantity").value(2))
                .andExpect(jsonPath("$.threshold").value(5))
                .andRespond(withSuccess("{\"status\":\"success\"}", MediaType.APPLICATION_JSON));

        notificationClient.triggerLowStockAlert(101L, 2, 5);

        mockServer.verify();
    }

    @Test
    @DisplayName("Contract: POST /notifications/trigger-restocked payload schema matches contract")
    void shouldHonorTriggerReplenishedContract() {
        mockServer.expect(requestTo("http://stockrefillnotificationservice/notifications/trigger-restocked"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Content-Type", MediaType.APPLICATION_JSON_VALUE))
                .andExpect(jsonPath("$.productId").value(101))
                .andExpect(jsonPath("$.newQuantity").value(50))
                .andRespond(withSuccess("{\"status\":\"success\"}", MediaType.APPLICATION_JSON));

        notificationClient.triggerStockReplenished(101L, 50);

        mockServer.verify();
    }
}
