
import {
  users,
  orders,
  orderItems,
  type User,
  type InsertUser,
  type Order,
  type InsertOrder,
  type OrderItem,
  type InsertOrderItem,
  type OrderWithItems,
} from "@shared/schema";
import { db } from "../config/db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createOrder(order: InsertOrder): Promise<Order>;
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  getUserOrders(userId: number): Promise<OrderWithItems[]>;
  
  getDailyRevenue(): Promise<any[]>;
  getTopCustomers(): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db
      .insert(orders)
      .values(insertOrder)
      .returning();
    return order;
  }

  async createOrderItem(insertOrderItem: InsertOrderItem): Promise<OrderItem> {
    const [orderItem] = await db
      .insert(orderItems)
      .values(insertOrderItem)
      .returning();
    return orderItem;
  }

  async getUserOrders(userId: number): Promise<OrderWithItems[]> {
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    const ordersWithItems: OrderWithItems[] = [];
    
    for (const order of userOrders) {
      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      
      ordersWithItems.push({
        ...order,
        items,
      });
    }

    return ordersWithItems;
  }

  async getDailyRevenue(): Promise<any[]> {
    const result = await db
      .select({
        date: sql<string>`DATE(${orders.createdAt})`,
        total: sql<string>`SUM(${orders.total})`,
        orderCount: sql<string>`COUNT(*)`,
      })
      .from(orders)
      .groupBy(sql`DATE(${orders.createdAt})`)
      .orderBy(sql`DATE(${orders.createdAt}) DESC`)
      .limit(30);

    return result;
  }

  async getTopCustomers(): Promise<any[]> {
    const result = await db
      .select({
        userId: orders.userId,
        userName: users.name,
        totalSpent: sql<string>`SUM(${orders.total})`,
        orderCount: sql<string>`COUNT(*)`,
      })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .groupBy(orders.userId, users.name)
      .orderBy(sql`SUM(${orders.total}) DESC`)
      .limit(10);

    return result;
  }
}

export const storage = new DatabaseStorage();
