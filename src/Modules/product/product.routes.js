import { Router } from "express";
import { authorization } from "../../middleware/authorization.middle.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import productController from "./product.controller.js";
import productValidation from "./product.validation.js";
import { uploadMedia } from "../../services/uploadMedia.js";
import productSizeValidation from "../productSize/productSize.validation.js";
import productSizeController from "../productSize/productSize.controller.js";
import productAdditionValidation from "../productAddition/productAddition.validation.js";
import productAdditionController from "../productAddition/productAddition.controller.js";

const router = Router();
const managerAccess = [
  apiAuth,
  authentication,
  authorization(["owner", "branch_manager"]),
];

// Create Product (Manager only)
router.post(
  "/",
  ...managerAccess,
  uploadMedia().single("food_pic"),
  validationMiddle(productValidation.createProductSchema),
  productController.createProduct,
);

// Get All Products (includes Category and Sizes with prices) - Public with apiAuth
router.get("/", apiAuth, productController.getAllProducts);

// Get Products with Sizes - Public with apiAuth
router.get("/sizes", apiAuth, productController.getProductsWithSizes);

router.post(
  "/sizes",
  ...managerAccess,
  validationMiddle(productSizeValidation.createProductSizeSchema),
  productSizeController.createProductSize,
);
router.get("/sizes/all", apiAuth, productSizeController.getAllProductSizes);
router.get(
  "/sizes/product/:productId",
  apiAuth,
  validationMiddle(productSizeValidation.productIdSchema),
  productSizeController.getSizesByProductId,
);
router.get(
  "/sizes/:id",
  apiAuth,
  validationMiddle(productSizeValidation.IdSchema),
  productSizeController.getProductSizeById,
);
router.put(
  "/sizes/:id",
  ...managerAccess,
  validationMiddle(productSizeValidation.updateProductSizeSchema),
  productSizeController.updateProductSize,
);
router.delete(
  "/sizes/:id",
  ...managerAccess,
  validationMiddle(productSizeValidation.IdSchema),
  productSizeController.deleteProductSize,
);

router.post(
  "/additions",
  ...managerAccess,
  validationMiddle(productAdditionValidation.createProductAdditionSchema),
  productAdditionController.createProductAddition,
);
router.get("/additions", apiAuth, productAdditionController.getAllProductAdditions);
router.get(
  "/additions/product/:productId",
  apiAuth,
  validationMiddle(productAdditionValidation.productIdSchema),
  productAdditionController.getAdditionsByProductId,
);
router.get(
  "/additions/:id",
  apiAuth,
  validationMiddle(productAdditionValidation.IdSchema),
  productAdditionController.getProductAdditionById,
);
router.put(
  "/additions/:id",
  ...managerAccess,
  validationMiddle(productAdditionValidation.updateProductAdditionSchema),
  productAdditionController.updateProductAddition,
);
router.delete(
  "/additions/:id",
  ...managerAccess,
  validationMiddle(productAdditionValidation.IdSchema),
  productAdditionController.deleteProductAddition,
);

// Get Products By Category - Public with apiAuth
router.get(
  "/category/:categoryId",
  apiAuth,
  validationMiddle(productValidation.categoryIdSchema),
  productController.getProductsByCategory,
);

// Get Product Full Details (Product + Category + Sizes + Additions + Discounts) - Public with apiAuth
router.get(
  "/:id/details",
  apiAuth,
  validationMiddle(productValidation.IdSchema),
  productController.getProductFullDetails,
);

// Get Product Additions Only - Public with apiAuth
router.get(
  "/:id/additions",
  apiAuth,
  validationMiddle(productValidation.IdSchema),
  productController.getProductAdditions,
);

// Get Product By Id - Public with apiAuth
router.get(
  "/:id",
  apiAuth,
  validationMiddle(productValidation.IdSchema),
  productController.getProductById,
);

// Update Product (Manager only)
router.put(
  "/:id",
  ...managerAccess,
  uploadMedia().single("food_pic"),
  validationMiddle(productValidation.updateProductSchema),
  productController.updateProduct,
);

// Toggle Product Availability (Manager only)
router.patch(
  "/:id/toggle-status",
  ...managerAccess,
  validationMiddle(productValidation.IdSchema),
  productController.toggleProductStatus,
);

// Delete Product (Manager only)
router.delete(
  "/:id",
  ...managerAccess,
  validationMiddle(productValidation.IdSchema),
  productController.deleteProduct,
);

export default router;
