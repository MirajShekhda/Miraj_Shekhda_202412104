import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { CartSheet } from "@/components/cart-sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Users, ShoppingBag, DollarSign } from "lucide-react";

interface RevenueData {
  date: string;
  total: string;
  orderCount: string;
}

interface TopCustomer {
  userId: number;
  userName: string;
  totalSpent: string;
  orderCount: string;
}

interface CategoryStats {
  category: string;
  productCount: number;
  avgPrice: number;
}

export default function AdminReports() {
  const [cartOpen, setCartOpen] = useState(false);

  const { data: dailyRevenue = [] } = useQuery<RevenueData[]>({
    queryKey: ["/api/reports/daily-revenue"],
  });

  const { data: topCustomers = [] } = useQuery<TopCustomer[]>({
    queryKey: ["/api/reports/top-customers"],
  });

  const { data: categoryStats = [] } = useQuery<CategoryStats[]>({
    queryKey: ["/api/reports/category-stats"],
  });

  const totalRevenue = dailyRevenue.reduce((sum, day) => sum + parseFloat(day.total), 0);
  const totalOrders = dailyRevenue.reduce((sum, day) => sum + parseInt(day.orderCount), 0);

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header onCartOpen={() => setCartOpen(true)} />
      
      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Reports & Analytics</h1>
            <p className="text-muted-foreground mt-1">Business insights and statistics</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-revenue">
                  ${totalRevenue.toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                <ShoppingBag className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-orders">
                  {totalOrders}
                </div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Top Customers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{topCustomers.length}</div>
                <p className="text-xs text-muted-foreground">Active buyers</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Categories</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{categoryStats.length}</div>
                <p className="text-xs text-muted-foreground">Product categories</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Daily Revenue (SQL Aggregation)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dailyRevenue.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No revenue data available</p>
                  ) : (
                    <div className="space-y-2">
                      {dailyRevenue.slice(0, 10).map((day, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                          data-testid={`revenue-${index}`}
                        >
                          <div>
                            <p className="font-medium">{new Date(day.date).toLocaleDateString()}</p>
                            <p className="text-sm text-muted-foreground">{day.orderCount} orders</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">${parseFloat(day.total).toFixed(2)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Customers (SQL Aggregation)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {topCustomers.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No customer data available</p>
                  ) : (
                    <div className="space-y-2">
                      {topCustomers.slice(0, 10).map((customer, index) => (
                        <div
                          key={customer.userId}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                          data-testid={`customer-${index}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{customer.userName}</p>
                              <p className="text-sm text-muted-foreground">{customer.orderCount} orders</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">${parseFloat(customer.totalSpent).toFixed(2)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Category Statistics (MongoDB Aggregation)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {categoryStats.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8 col-span-full">
                      No category data available
                    </p>
                  ) : (
                    categoryStats.map((stat, index) => (
                      <div
                        key={stat.category}
                        className="p-4 rounded-lg bg-muted/50 space-y-2"
                        data-testid={`category-${index}`}
                      >
                        <h3 className="font-semibold text-lg">{stat.category}</h3>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Products</span>
                            <span className="font-medium">{stat.productCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Avg Price</span>
                            <span className="font-medium">${stat.avgPrice.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <CartSheet isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
