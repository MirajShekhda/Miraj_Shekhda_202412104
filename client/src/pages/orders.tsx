import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { OrderWithItems } from "@shared/schema";
import { Header } from "@/components/header";
import { CartSheet } from "@/components/cart-sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package } from "lucide-react";
import { format } from "date-fns";

export default function Orders() {
  const [cartOpen, setCartOpen] = useState(false);

  const { data: orders = [], isLoading } = useQuery<OrderWithItems[]>({
    queryKey: ["/api/orders"],
  });

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header onCartOpen={() => setCartOpen(true)} />
      
      <main className="flex-1 py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold mb-8">My Orders</h1>

          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <Card>
                    <CardHeader>
                      <div className="h-6 bg-muted rounded w-1/3" />
                    </CardHeader>
                    <CardContent>
                      <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                      <div className="h-4 bg-muted rounded w-2/3" />
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16">
              <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No orders yet</h3>
              <p className="text-muted-foreground">Start shopping to see your orders here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Card key={order.id} data-testid={`card-order-${order.id}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">
                        Order #{order.id}
                      </CardTitle>
                      <Badge>Completed</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(order.createdAt), "PPP 'at' p")}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <div className="flex gap-2">
                            <span className="text-muted-foreground">
                              {item.product?.name || `Product ${item.productId}`}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              x{item.quantity}
                            </Badge>
                          </div>
                          <span className="font-medium">
                            ${parseFloat(item.priceAtPurchase).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between pt-2 border-t font-semibold">
                      <span>Total</span>
                      <span data-testid={`text-order-total-${order.id}`}>
                        ${parseFloat(order.total).toFixed(2)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <CartSheet isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
