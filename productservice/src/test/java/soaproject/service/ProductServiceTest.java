package soaproject.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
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

import soaproject.model.Product;
import soaproject.repository.ProductRepository;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

	@Mock
	private ProductRepository productRepository;

	@InjectMocks
	private ProductService productService;

	private Product milk;

	@BeforeEach
	void setUp() {
		milk = new Product();
		milk.setProductId(1L);
		milk.setName("Organic Milk 1L");
		milk.setCategory("Dairy");
		milk.setPrice(new BigDecimal("3.99"));
		milk.setStockQuantity(50);
	}

	@Test
	@DisplayName("addProduct: Successfully save product")
	void testAddProduct() {
		when(productRepository.save(any(Product.class))).thenReturn(milk);

		Product saved = productService.addProduct(milk);

		assertNotNull(saved);
		assertEquals("Organic Milk 1L", saved.getName());
		assertEquals(new BigDecimal("3.99"), saved.getPrice());
		verify(productRepository, times(1)).save(milk);
	}

	@Test
	@DisplayName("getAllProducts: Return all products")
	void testGetAllProducts() {
		Product bread = new Product();
		bread.setProductId(2L);
		bread.setName("Sourdough Bread");

		when(productRepository.findAll()).thenReturn(List.of(milk, bread));

		List<Product> products = productService.getAllProducts();
		assertEquals(2, products.size());
	}

	@Test
	@DisplayName("getProductById: Found existing product")
	void testGetProductById_Found() {
		when(productRepository.findById(1L)).thenReturn(Optional.of(milk));

		Object result = productService.getProductById(1L);
		assertTrue(result instanceof Product);
		assertEquals("Organic Milk 1L", ((Product) result).getName());
	}

	@Test
	@DisplayName("getProductById: Not found returns error map")
	void testGetProductById_NotFound() {
		when(productRepository.findById(999L)).thenReturn(Optional.empty());

		Object result = productService.getProductById(999L);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Product 999 not found", map.get("message"));
	}

	@Test
	@DisplayName("updateProduct: Successfully updates existing product")
	void testUpdateProduct_Success() {
		Product updatedInfo = new Product();
		updatedInfo.setName("Organic Milk 1L (Updated)");
		updatedInfo.setCategory("Dairy");
		updatedInfo.setPrice(new BigDecimal("4.25"));
		updatedInfo.setStockQuantity(75);

		when(productRepository.findById(1L)).thenReturn(Optional.of(milk));
		when(productRepository.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));

		Object result = productService.updateProduct(1L, updatedInfo);
		assertTrue(result instanceof Product);
		Product p = (Product) result;
		assertEquals("Organic Milk 1L (Updated)", p.getName());
		assertEquals(new BigDecimal("4.25"), p.getPrice());
		assertEquals(75, p.getStockQuantity());
	}

	@Test
	@DisplayName("updateProduct: Fails if product does not exist")
	void testUpdateProduct_NotFound() {
		when(productRepository.findById(999L)).thenReturn(Optional.empty());

		Object result = productService.updateProduct(999L, milk);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Product 999 not found", map.get("message"));
	}

	@Test
	@DisplayName("deleteProduct: Successfully deletes product")
	void testDeleteProduct_Success() {
		when(productRepository.existsById(1L)).thenReturn(true);
		doNothing().when(productRepository).deleteById(1L);

		Object result = productService.deleteProduct(1L);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("success", map.get("status"));
		assertEquals("Product 1 deleted", map.get("message"));
		verify(productRepository, times(1)).deleteById(1L);
	}

	@Test
	@DisplayName("deleteProduct: Fails if product does not exist")
	void testDeleteProduct_NotFound() {
		when(productRepository.existsById(999L)).thenReturn(false);

		Object result = productService.deleteProduct(999L);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Product 999 not found", map.get("message"));
		verify(productRepository, never()).deleteById(anyLong());
	}
}
