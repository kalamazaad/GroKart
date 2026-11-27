package soaproject.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import soaproject.model.Product;
import soaproject.repository.ProductRepository;

@Service
public class ProductService {

	private final ProductRepository productRepository;

	public ProductService(ProductRepository productRepository) {
		this.productRepository = productRepository;
	}

	public Product addProduct(Product product) {
		return productRepository.save(product);
	}

	public List<Product> getAllProducts() {
		return productRepository.findAll();
	}

	// Called directly by shoppers browsing the catalog AND by Order Service
	// (Order -> Product) to price each cart line at checkout time.
	public Object getProductById(Long id) {
		return productRepository.findById(id).<Object>map(p -> p).orElseGet(() -> notFound(id));
	}

	public Object updateProduct(Long id, Product updated) {
		return productRepository.findById(id).<Object>map(existing -> {
			existing.setName(updated.getName());
			existing.setCategory(updated.getCategory());
			existing.setPrice(updated.getPrice());
			existing.setStockQuantity(updated.getStockQuantity());
			return productRepository.save(existing);
		}).orElseGet(() -> notFound(id));
	}

	public Object deleteProduct(Long id) {
		Map<String, Object> response = new HashMap<>();
		if (!productRepository.existsById(id)) {
			return notFound(id);
		}
		productRepository.deleteById(id);
		response.put("status", "success");
		response.put("message", "Product " + id + " deleted");
		return response;
	}

	private Map<String, Object> notFound(Long id) {
		Map<String, Object> response = new HashMap<>();
		response.put("status", "error");
		response.put("message", "Product " + id + " not found");
		return response;
	}
}
