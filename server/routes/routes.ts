import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { ProductModel, connectMongoDB } from "./mongodb";
import { hashPassword, verifyPassword, generateToken, authenticate, requireAdmin } from "./controllers/auth";
import { loginSchema, registerSchema, insertProductSchema, UserContext } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  await connectMongoDB();

  app.use(express.json());

  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(data.email);
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const passwordHash = await hashPassword(data.password);
      const user = await storage.createUser({
        name: data.name,
        email: data.email,
        passwordHash,
        role: data.role,
      });

      const userContext: UserContext = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };

      const token = generateToken(userContext);
      res.json({ user: userContext, token });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const validPassword = await verifyPassword(data.password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const userContext: UserContext = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };

      const token = generateToken(userContext);
      res.json({ user: userContext, token });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/logout", authenticate, async (req, res) => {
    res.json({ success: true });
  });

  app.get("/api/products", authenticate, async (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const category = (req.query.category as string) || "all";
      const sortBy = (req.query.sortBy as string) || "price_desc";
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 12;

      const query: any = {};
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ];
      }
      if (category !== "all") {
        query.category = category;
      }

      let sort: any = {};
      switch (sortBy) {
        case "price_desc":
          sort = { price: -1 };
          break;
        case "price_asc":
          sort = { price: 1 };
          break;
        case "name_asc":
          sort = { name: 1 };
          break;
        case "name_desc":
          sort = { name: -1 };
          break;
        default:
          sort = { price: -1 }; 
      }

      const total = await ProductModel.countDocuments(query);
      const products = await ProductModel.find(query)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit);

      res.json({
        products,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/products/all", authenticate, requireAdmin, async (req, res) => {
    try {
      const products = await ProductModel.find().sort({ updatedAt: -1 });
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/products/categories", authenticate, async (req, res) => {
    try {
      const categories = await ProductModel.distinct("category");
      res.json(categories);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/products", authenticate, requireAdmin, async (req, res) => {
    try {
      const data = insertProductSchema.parse(req.body);
      
      const product = new ProductModel({
        ...data,
        updatedAt: new Date(),
      });
      
      await product.save();
      res.json(product);
    } catch (error: any) {
      if (error.code === 11000) {
        return res.status(400).json({ error: "SKU already exists" });
      }
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/products/:id", authenticate, requireAdmin, async (req, res) => {
    try {
      const data = insertProductSchema.parse(req.body);
      
      const product = await ProductModel.findByIdAndUpdate(
        req.params.id,
        { ...data, updatedAt: new Date() },
        { new: true, runValidators: true }
      );

      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      res.json(product);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/products/:id", authenticate, requireAdmin, async (req, res) => {
    try {
      const product = await ProductModel.findByIdAndDelete(req.params.id);
      
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/orders", authenticate, async (req, res) => {
    try {
      const user = (req as any).user as UserContext;
      const { items, shippingInfo } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Invalid order items" });
      }

      let serverCalculatedTotal = 0;
      const validatedItems = [];

      for (const item of items) {
        const product = await ProductModel.findById(item.productId);
        
        if (!product) {
          return res.status(400).json({ error: `Product ${item.productId} not found` });
        }
        
        if (product.stock < item.quantity) {
          return res.status(400).json({ 
            error: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}` 
          });
        }
        
        const itemTotal = product.price * item.quantity;
        serverCalculatedTotal += itemTotal;
        
        validatedItems.push({
          productId: item.productId,
          quantity: item.quantity,
          currentPrice: product.price,
        });
      }

      for (const item of validatedItems) {
        const product = await ProductModel.findById(item.productId);
        if (product) {
          product.stock -= item.quantity;
          await product.save();
        }
      }

      const order = await storage.createOrder({
        userId: user.id,
        total: serverCalculatedTotal.toFixed(2),
      });

      for (const item of validatedItems) {
        await storage.createOrderItem({
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          priceAtPurchase: item.currentPrice.toFixed(2),
        });
      }

      res.json(order);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/orders", authenticate, async (req, res) => {
    try {
      const user = (req as any).user as UserContext;
      const orders = await storage.getUserOrders(user.id);

      for (const order of orders) {
        for (const item of order.items) {
          const product = await ProductModel.findById(item.productId);
          if (product) {
            (item as any).product = product;
          }
        }
      }

      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/daily-revenue", authenticate, requireAdmin, async (req, res) => {
    try {
      const revenue = await storage.getDailyRevenue();
      res.json(revenue);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/top-customers", authenticate, requireAdmin, async (req, res) => {
    try {
      const customers = await storage.getTopCustomers();
      res.json(customers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/category-stats", authenticate, requireAdmin, async (req, res) => {
    try {
      const stats = await ProductModel.aggregate([
        {
          $group: {
            _id: "$category",
            productCount: { $sum: 1 },
            avgPrice: { $avg: "$price" },
          },
        },
        {
          $project: {
            _id: 0,
            category: "$_id",
            productCount: 1,
            avgPrice: { $round: ["$avgPrice", 2] },
          },
        },
        {
          $sort: { productCount: -1 },
        },
      ]);

      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
