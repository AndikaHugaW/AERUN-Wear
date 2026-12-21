"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type FAQ = {
  id: string;
  question: string;
  answer: string;
  category: string;
};

export default function AdminHelp() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);

  const faqs: FAQ[] = [
    {
      id: "1",
      question: "How do I manage orders?",
      answer: "Go to the Orders page to view all customer orders. Open an order to mark it as paid, shipped, completed, or cancelled. Cancelling returns the stock and the voucher usage.",
      category: "orders",
    },
    {
      id: "2",
      question: "How do I add a new product?",
      answer: "Navigate to the Products page and click 'Add New Product'. Fill in the product details and price, upload the images, and add at least one variant with its stock.",
      category: "products",
    },
    {
      id: "3",
      question: "How do I create discount codes?",
      answer: "Go to the Discount page and click 'Create Discount'. Set the discount type (percentage or fixed), value, and validity period.",
      category: "discounts",
    },
    {
      id: "4",
      question: "How do I view analytics?",
      answer: "The Analytics page shows sales, orders, and categories for the period you choose. Sales count paid orders only.",
      category: "analytics",
    },
    {
      id: "5",
      question: "How do I add an admin?",
      answer: "Run npm run admin:create in the project folder. Admin Accounts in the Tools section lists everyone who has access.",
      category: "admins",
    },
  ];

  const categories = ["all", "orders", "products", "discounts", "analytics", "admins"];

  const filteredFAQs = selectedCategory === "all"
    ? faqs
    : faqs.filter(faq => faq.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-medium text-gray-900 mb-2">Help</h1>
            <p className="text-gray-600">Find answers to common questions</p>
          </div>

          {/* Categories */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedCategory === category
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* FAQs */}
          <div className="space-y-4">
            {filteredFAQs.map((faq) => (
              <Card key={faq.id}>
                <CardHeader>
                  <button
                    onClick={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                    className="w-full text-left"
                  >
                    <CardTitle className="flex items-center justify-between">
                      <span>{faq.question}</span>
                      <svg
                        className={`w-5 h-5 transition-transform ${
                          expandedFAQ === faq.id ? "transform rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </CardTitle>
                  </button>
                </CardHeader>
                {expandedFAQ === faq.id && (
                  <CardContent>
                    <p className="text-gray-600">{faq.answer}</p>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}

