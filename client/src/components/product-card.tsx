import { Product } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Package } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { user } = useAuth();

  const handleAddToCart = () => {
    if (product.stock > 0) {
      addToCart(product);
    }
  };

  return (
    <Card
      className="group overflow-hidden transition-all hover-elevate"
      data-testid={`card-product-${product._id}`}
    >
      <div className="aspect-[4/3] overflow-hidden bg-muted relative">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            <Package className="h-16 w-16 text-muted-foreground" />
          </div>
        )}
        <Badge className="absolute top-2 right-2 text-xs" variant="secondary">
          {product.category}
        </Badge>
      </div>
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-lg line-clamp-1" data-testid={`text-product-name-${product._id}`}>
            {product.name}
          </h3>
          {product.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {product.description}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold tabular-nums" data-testid={`text-price-${product._id}`}>
              ${product.price.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground">
              {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
            </p>
          </div>
        </div>
        {user && (
          <Button
            className="w-full gap-2"
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            data-testid={`button-add-to-cart-${product._id}`}
          >
            <ShoppingCart className="h-4 w-4" />
            {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
          </Button>
        )}
      </div>
    </Card>
  );
}
