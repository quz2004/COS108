// productData.js
// Part 1 – App 1: Mock product data for the Campus Tech Store
//
// HOW TO USE:
//   Your Copilot prompt was: "Create a JavaScript file called productData.js that
//   exports an array of 10 products for a campus tech store..."
//   The array below is a sample solution. Replace or extend it with your own products!
//
// FIELDS EACH PRODUCT NEEDS:
//   id          – unique number (used as React key and URL parameter)
//   name        – product display name
//   price       – number (used for calculations, NOT a string)
//   image       – placeholder image URL
//   category    – one of: "Laptops", "Tablets", "Accessories", "Audio"
//   stock       – integer: how many are available
//   description – 1-2 sentence product description
//   featured    – boolean: show on homepage hero (make 3 featured)
//   onSale      – boolean: show SALE badge (make 2 on sale)

const productData = [
  {
    id: 1,
    name: "MacBook Air M3",
    price: 1299,
    image: "https://picsum.photos/seed/macbook/300/200",
    category: "Laptops",
    stock: 18,
    description: "Ultra-thin laptop with Apple M3 chip. Perfect for coursework and creative projects.",
    featured: true,
    onSale: false,
  },
  {
    id: 2,
    name: "Dell XPS 13",
    price: 999,
    image: "https://picsum.photos/seed/dellxps/300/200",
    category: "Laptops",
    stock: 7,
    description: "Compact Windows laptop with OLED display. Great for productivity on the go.",
    featured: false,
    onSale: true,
  },
  {
    id: 3,
    name: "Lenovo ThinkPad X1",
    price: 1149,
    image: "https://picsum.photos/seed/thinkpad/300/200",
    category: "Laptops",
    stock: 12,
    description: "Business-grade laptop with outstanding keyboard and all-day battery life.",
    featured: false,
    onSale: false,
  },
  {
    id: 4,
    name: "iPad Pro 11-inch",
    price: 799,
    image: "https://picsum.photos/seed/ipadpro/300/200",
    category: "Tablets",
    stock: 25,
    description: "Professional tablet with M2 chip. Ideal for note-taking and digital art.",
    featured: true,
    onSale: false,
  },
  {
    id: 5,
    name: "Samsung Galaxy Tab S9",
    price: 649,
    image: "https://picsum.photos/seed/galaxytab/300/200",
    category: "Tablets",
    stock: 0,
    description: "Android tablet with S-Pen included. Great for students who prefer Android.",
    featured: false,
    onSale: false,
  },
  {
    id: 6,
    name: "Sony WH-1000XM5",
    price: 349,
    image: "https://picsum.photos/seed/sonywh/300/200",
    category: "Audio",
    stock: 30,
    description: "Industry-leading noise cancelling headphones. Ideal for focusing in noisy spaces.",
    featured: true,
    onSale: false,
  },
  {
    id: 7,
    name: "AirPods Pro",
    price: 249,
    image: "https://picsum.photos/seed/airpodspro/300/200",
    category: "Audio",
    stock: 3,
    description: "True wireless earbuds with adaptive noise cancellation and spatial audio.",
    featured: false,
    onSale: true,
  },
  {
    id: 8,
    name: "USB-C Hub 7-in-1",
    price: 49,
    image: "https://picsum.photos/seed/usbhub/300/200",
    category: "Accessories",
    stock: 50,
    description: "Expand your laptop ports with HDMI, USB-A, SD card reader and more.",
    featured: false,
    onSale: false,
  },
  {
    id: 9,
    name: "Logitech MX Master 3",
    price: 99,
    image: "https://picsum.photos/seed/mxmaster/300/200",
    category: "Accessories",
    stock: 22,
    description: "Ergonomic wireless mouse with customizable buttons and fast scrolling.",
    featured: false,
    onSale: false,
  },
  {
    id: 10,
    name: "Keychron K2 Keyboard",
    price: 89,
    image: "https://picsum.photos/seed/keychron/300/200",
    category: "Accessories",
    stock: 8,
    description: "Compact mechanical keyboard with wireless connectivity and RGB backlighting.",
    featured: false,
    onSale: false,
  },
];

export default productData;
