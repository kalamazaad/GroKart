package soaproject.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import soaproject.model.Product;
import soaproject.service.ProductService;

@ExtendWith(MockitoExtension.class)
class ProductControllerTest {

	private MockMvc mockMvc;

	@Mock
	private ProductService productService;

	@InjectMocks
	private ProductController productController;

	private Product milk;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.standaloneSetup(productController).build();

		milk = new Product();
		milk.setProductId(1L);
		milk.setName("Organic Milk");
		milk.setCategory("Dairy");
		milk.setPrice(new BigDecimal("3.99"));
		milk.setStockQuantity(50);
	}

	@Test
	@DisplayName("POST /products: Creates new product")
	void testCreateProduct() throws Exception {
		when(productService.addProduct(any(Product.class))).thenReturn(milk);

		String json = """
				{
					"name": "Organic Milk",
					"category": "Dairy",
					"price": 3.99,
					"stockQuantity": 50
				}
				""";

		mockMvc.perform(post("/products")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.productId").value(1))
				.andExpect(jsonPath("$.name").value("Organic Milk"))
				.andExpect(jsonPath("$.price").value(3.99));
	}

	@Test
	@DisplayName("GET /products: Retrieves all catalog products")
	void testGetAllProducts() throws Exception {
		when(productService.getAllProducts()).thenReturn(List.of(milk));

		mockMvc.perform(get("/products"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].productId").value(1))
				.andExpect(jsonPath("$[0].name").value("Organic Milk"));
	}

	@Test
	@DisplayName("GET /products/{id}: Retrieves specific product by ID")
	void testGetProductById() throws Exception {
		when(productService.getProductById(1L)).thenReturn(milk);

		mockMvc.perform(get("/products/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.productId").value(1))
				.andExpect(jsonPath("$.name").value("Organic Milk"));
	}

	@Test
	@DisplayName("PUT /products/{id}: Updates existing product")
	void testUpdateProduct() throws Exception {
		Product updated = new Product();
		updated.setProductId(1L);
		updated.setName("Organic Whole Milk");
		updated.setCategory("Dairy");
		updated.setPrice(new BigDecimal("4.19"));
		updated.setStockQuantity(60);

		when(productService.updateProduct(eq(1L), any(Product.class))).thenReturn(updated);

		String json = """
				{
					"name": "Organic Whole Milk",
					"category": "Dairy",
					"price": 4.19,
					"stockQuantity": 60
				}
				""";

		mockMvc.perform(put("/products/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Organic Whole Milk"))
				.andExpect(jsonPath("$.price").value(4.19));
	}

	@Test
	@DisplayName("DELETE /products/{id}: Deletes product")
	void testDeleteProduct() throws Exception {
		Map<String, Object> resp = Map.of("status", "success", "message", "Product 1 deleted");
		when(productService.deleteProduct(1L)).thenReturn(resp);

		mockMvc.perform(delete("/products/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"))
				.andExpect(jsonPath("$.message").value("Product 1 deleted"));
	}
}
