import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchProducts,
  selectProduct,
  selectProducts,
  selectProductsStatus,
  selectProductsError,
  fetchProduct,
} from "../store/slices/productSlice";
import { addToCart } from "../store/slices/cartSlice";
import {
  trackProductView,
  trackAddToCart,
} from "../utils/trendingMetricsTracker";
import { trackViewItem } from "../utils/ecommerceTracking";
import { canManageWishlist } from "../utils/wishlistAuth";
import {
  selectAuthUser,
  selectAuthChecked,
  selectIsAuthenticated,
} from "../store/slices/authSlice";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import toast from "react-hot-toast";
import DOMPurify from "dompurify";
import { resolveMediaUrl } from "../utils/mediaUrl";
import {
  FaStar,
  FaRegStar,
  FaShoppingCart,
  FaHeart,
  FaShare,
  FaChevronDown,
  FaChevronUp,
  FaUpload,
  FaEdit,
  FaTrash,
} from "react-icons/fa";
import { MdVerified } from "react-icons/md";

const SHAKE_ANIMATION_STYLES = `
  @keyframes shake {
    0% { transform: skewY(0deg); }
    25% { transform: skewY(3deg); }
    50% { transform: skewY(0deg); }
    75% { transform: skewY(-3deg); }
    100% { transform: skewY(0deg); }
  }

  .shake-animate {
    animation: shake 0.4s ease-in-out !important;
  }
`;

let lastTrackedProductViewId = "";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const product = useSelector(selectProduct);
  const productList = useSelector(selectProducts);
  const status = useSelector(selectProductsStatus);
  const error = useSelector(selectProductsError);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const authChecked = useSelector(selectAuthChecked);
  const user = useSelector(selectAuthUser);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const isAdmin = user?.role === "admin";

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    faqs: false,
    reviews: true,
    quality: false,
  });
  const [shakeButton, setShakeButton] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewImageName, setReviewImageName] = useState("");
  const [reviewMediaFile, setReviewMediaFile] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 0,
    content: "",
  });
  const [guestReviewIds, setGuestReviewIds] = useState(() => {
    try {
      const raw = localStorage.getItem("guestReviewIds");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const API_URL = import.meta.env.VITE_API_URL || "/api";
  const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

  const saveGuestReviewId = (productId, reviewId) => {
    setGuestReviewIds((prev) => ({
      ...prev,
      [reviewId]: { productId, timestamp: Date.now() },
    }));
    const updated = {
      ...guestReviewIds,
      [reviewId]: { productId, timestamp: Date.now() },
    };
    localStorage.setItem("guestReviewIds", JSON.stringify(updated));
  };

  const isGuestReviewOwner = (reviewId) => {
    return reviewId in guestReviewIds;
  };

  const getWishlistItems = () => {
    try {
      const raw = localStorage.getItem("wishlistItems");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveWishlistItems = (items) => {
    localStorage.setItem("wishlistItems", JSON.stringify(items));
  };

  const getRecentlyViewedItems = () => {
    try {
      const raw = localStorage.getItem("recentlyViewedItems");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveRecentlyViewedItems = (items) => {
    localStorage.setItem("recentlyViewedItems", JSON.stringify(items));
  };

  const getPrimaryProductImage = (item) => {
    const rawImage =
      item?.image || item?.images?.[0]?.url || item?.images?.[0] || "";
    if (!rawImage) return "/placeholder-product.jpg";
    if (/^https?:\/\//i.test(rawImage)) return resolveMediaUrl(rawImage);
    if (rawImage.startsWith("/")) return `${SERVER_URL}${rawImage}`;
    return rawImage;
  };

  const briefDescriptionPoints = Array.isArray(product?.briefDescriptionPoints)
    ? product.briefDescriptionPoints
        .map((point) => String(point).trim())
        .filter(Boolean)
    : (product?.briefDescription || "")
        .split(/\r?\n/)
        .map((point) => point.trim())
        .filter(Boolean);

  const sanitizedFaqContent = DOMPurify.sanitize(product?.faqContent || "");
  const qualityPromiseParagraph = (product?.qualityPromiseContent || "").trim();
  const displayPrice = Number(product?.salePrice ?? product?.price ?? 0);
  const listPrice = Number(product?.originalPrice ?? product?.price ?? 0);
  const hasDiscount =
    Number.isFinite(listPrice) &&
    Number.isFinite(displayPrice) &&
    listPrice > displayPrice;
  const discountPercent = hasDiscount
    ? Math.round(((listPrice - displayPrice) / listPrice) * 100)
    : 0;
  const relatedProducts = (productList || [])
    .filter(
      (item) =>
        String(item?._id) !== String(product?._id) &&
        item?.category === product?.category,
    )
    .slice(0, 4);
  const reviewItems = Array.isArray(product?.reviews) ? product.reviews : [];
  const sortedReviews = [...reviewItems].sort(
    (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0),
  );
  const reviewCount = sortedReviews.length;
  const averageReviewRating = reviewCount
    ? sortedReviews.reduce((sum, item) => sum + Number(item?.rating || 0), 0) /
      reviewCount
    : 0;

  const galleryItems = (() => {
    const normalized = Array.isArray(product?.images)
      ? product.images
          .map((entry) => {
            const resolvedUrl = resolveMediaUrl(entry?.url || entry || "");
            if (!resolvedUrl) {
              return null;
            }

            const zoom = Number.isFinite(Number(entry?.crop_zoom))
              ? Math.max(1, Math.min(3, Number(entry.crop_zoom)))
              : 1;

            return {
              src: resolvedUrl,
              cropZoom: zoom,
            };
          })
          .filter(Boolean)
      : [];

    const fallbackPrimary = resolveMediaUrl(product?.image || "");
    if (
      fallbackPrimary &&
      !normalized.some((entry) => entry.src === fallbackPrimary)
    ) {
      normalized.unshift({ src: fallbackPrimary, cropZoom: 1 });
    }

    if (normalized.length === 0) {
      return [{ src: "/placeholder-product.jpg", cropZoom: 1 }];
    }

    return normalized;
  })();

  const formatReviewDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    });
  };

  const parseReviewContent = (value = "") => {
    const normalizedLines = String(value)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (normalizedLines.length > 1) {
      return {
        title: normalizedLines[0],
        body: normalizedLines.slice(1).join(" "),
      };
    }

    const singleLine = normalizedLines[0] || "";
    return {
      title: singleLine.split(/[.!?]/)[0]?.trim() || "Review",
      body: singleLine,
    };
  };

  const handleReviewFieldChange = (field, value) => {
    setReviewForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleReviewImageChange = (e) => {
    const file = e.target.files?.[0];
    setReviewMediaFile(file || null);
    setReviewImageName(file ? file.name : "");
  };

  const resetReviewForm = () => {
    setReviewForm({
      rating: 0,
      content: "",
    });
    setReviewImageName("");
    setReviewMediaFile(null);
  };

  const openReviewForm = () => {
    if (!authChecked) {
      toast.error("Please wait while your session is checked.");
      return;
    }

    if (accessToken && !isAuthenticated) {
      toast.error("Your session could not be verified. Please sign in again.");
      return;
    }

    if (isAdmin) {
      toast.error("Admin accounts cannot submit reviews");
      return;
    }

    setExpandedSections((prev) => ({ ...prev, reviews: true }));
    setShowReviewForm(true);
  };

  const uploadReviewMedia = async (file, token) => {
    const formData = new FormData();
    const isVideo = file.type.startsWith("video/");
    formData.append(token ? (isVideo ? "video" : "image") : "file", file);

    const endpoint = token
      ? isVideo
        ? "/upload/video"
        : "/upload"
      : "/upload/review";
    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "/api"}${endpoint}`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      },
    );

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result?.error || "Failed to upload review media.");
    }

    return {
      ...result.data,
      mediaType: isVideo ? "video" : "image",
    };
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!authChecked || (accessToken && !isAuthenticated)) {
      toast.error("Your session could not be verified. Please sign in again.");
      return;
    }

    if (!reviewForm.rating) {
      toast.error("Please select a rating.");
      return;
    }

    if (!reviewForm.content.trim()) {
      toast.error("Please add your review content.");
      return;
    }

    if (!product?._id) {
      toast.error("Product details are not available. Please reload the page.");
      return;
    }

    const token = isAuthenticated ? accessToken : null;

    if (isAuthenticated && !token) {
      toast.error("Your session has expired. Please login again.");
      return;
    }

    setSubmittingReview(true);

    try {
      let uploadedMedia;
      if (reviewMediaFile) {
        uploadedMedia = await uploadReviewMedia(reviewMediaFile, token);
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || "/api"}/products/${product._id}/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            rating: reviewForm.rating,
            comment: reviewForm.content.trim(),
            title: reviewForm.title?.trim() || "",
            media: uploadedMedia,
          }),
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result?.details?.[0]?.msg || result?.error || "Failed to submit review.",
        );
      }

      if (!isAuthenticated && result.data?.reviewId) {
        saveGuestReviewId(product._id, result.data.reviewId);
      }

      toast.success("Review submitted successfully.");
      resetReviewForm();
      setShowReviewForm(false);
      dispatch(fetchProduct({ id, skipCache: true }));
    } catch (submitError) {
      toast.error(submitError.message || "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleEditReview = (review) => {
    setEditingReviewId(review._id);
    setReviewForm({
      rating: review.rating,
      content: review.comment,
      title: review.title || "",
    });
    if (review.media?.url) {
      setReviewImageName(
        review.media.url.split("/").pop() || "Media attached"
      );
    }
    setExpandedSections((prev) => ({ ...prev, reviews: true }));
    setShowReviewForm(true);
  };

  const handleUpdateReview = async (e) => {
    e.preventDefault();

    if (!authChecked || (accessToken && !isAuthenticated)) {
      toast.error("Your session could not be verified. Please sign in again.");
      return;
    }

    if (!reviewForm.rating) {
      toast.error("Please select a rating.");
      return;
    }

    if (!reviewForm.content.trim()) {
      toast.error("Please add your review content.");
      return;
    }

    if (!product?._id || !editingReviewId) {
      toast.error("Error: Unable to update review.");
      return;
    }

    setSubmittingReview(true);

    try {
      let uploadedMedia;
      if (reviewMediaFile) {
        uploadedMedia = await uploadReviewMedia(reviewMediaFile, accessToken);
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || "/api"}/products/${product._id}/reviews/${editingReviewId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            rating: reviewForm.rating,
            comment: reviewForm.content.trim(),
            title: reviewForm.title?.trim() || "",
            media: uploadedMedia,
          }),
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result?.details?.[0]?.msg || result?.error || "Failed to update review."
        );
      }

      toast.success("Review updated successfully.");
      resetReviewForm();
      setShowReviewForm(false);
      setEditingReviewId(null);
      dispatch(fetchProduct({ id, skipCache: true }));
    } catch (submitError) {
      toast.error(submitError.message || "Failed to update review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!confirm("Are you sure you want to delete this review?")) {
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || "/api"}/products/${product._id}/reviews/${reviewId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result?.error || "Failed to delete review.");
      }

      toast.success("Review deleted successfully.");
      dispatch(fetchProduct({ id, skipCache: true }));
    } catch (error) {
      toast.error(error.message || "Failed to delete review.");
    }
  };

  useEffect(() => {
    setShakeButton(true);
    setTimeout(() => setShakeButton(false), 500);
    
    const interval = setInterval(() => {
      setShakeButton(true);
      setTimeout(() => setShakeButton(false), 500);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (id) {
      dispatch(fetchProduct(id));
      trackProductView(id);
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (!product?._id) {
      return;
    }

    const trackKey = String(product._id);
    if (trackKey === lastTrackedProductViewId) {
      return;
    }

    trackViewItem({ product });
    lastTrackedProductViewId = trackKey;
  }, [product?._id]);

  useEffect(() => {
    if (product?.category) {
      dispatch(fetchProducts({ category: product.category, limit: 12 }));
    }
  }, [dispatch, product?.category]);

  useEffect(() => {
    if (product) {
      setSelectedImage(0);
    }
  }, [product]);

  useEffect(() => {
    if (selectedImage >= galleryItems.length) {
      setSelectedImage(0);
    }
  }, [galleryItems.length, selectedImage]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const isTypingField =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTypingField || galleryItems.length <= 1) {
        return;
      }

      if (event.key === "ArrowRight") {
        setSelectedImage(
          (currentIndex) => (currentIndex + 1) % galleryItems.length,
        );
      }

      if (event.key === "ArrowLeft") {
        setSelectedImage(
          (currentIndex) =>
            (currentIndex - 1 + galleryItems.length) % galleryItems.length,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [galleryItems.length]);

  useEffect(() => {
    if (!product?._id) return;

    const recentlyViewed = getRecentlyViewedItems().filter(
      (item) => String(item?._id) !== String(product._id),
    );

    const nextItems = [
      {
        _id: product._id,
        name: product.name,
        price: product.price,
        image: getPrimaryProductImage(product),
        category: product.category,
        viewedAt: new Date().toISOString(),
      },
      ...recentlyViewed,
    ].slice(0, 8);

    saveRecentlyViewedItems(nextItems);
  }, [product?._id]);

  useEffect(() => {
    if (!product?._id) {
      setIsWishlisted(false);
      return;
    }

    const wishlistItems = getWishlistItems();
    setIsWishlisted(
      wishlistItems.some((item) => String(item?._id) === String(product._id)),
    );
  }, [product?._id]);

  const handleAddToCart = () => {
    if (isAdmin) {
      toast.error("Admin accounts cannot add products to cart");
      return;
    }

    dispatch(
      addToCart({
        product,
        quantity,
      }),
    );

    trackAddToCart(product._id);
    toast.success(`${product.name} added to cart!`);
  };

  const handleQuantityChange = (change) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= product.stock) {
      setQuantity(newQuantity);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.shortDescription || "",
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleToggleWishlist = () => {
    if (!product?._id) return;

    if (!canManageWishlist(Boolean(isAuthenticated && user))) {
      toast.error("Please login or register to add products to wishlist");
      navigate("/login");
      return;
    }

    const wishlistItems = getWishlistItems();
    const existingIndex = wishlistItems.findIndex(
      (item) => String(item?._id) === String(product._id),
    );

    if (existingIndex !== -1) {
      wishlistItems.splice(existingIndex, 1);
      saveWishlistItems(wishlistItems);
      setIsWishlisted(false);
      toast.success("Removed from wishlist");
      return;
    }

    const wishlistProduct = {
      _id: product._id,
      name: product.name,
      price: product.price,
      image: getPrimaryProductImage(product),
      category: product.category,
    };

    saveWishlistItems([wishlistProduct, ...wishlistItems]);
    setIsWishlisted(true);
    toast.success("Added to wishlist");
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<FaStar key={i} className="text-yellow-400" />);
    }

    if (hasHalfStar) {
      stars.push(<FaStar key="half" className="text-yellow-400" />);
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<FaRegStar key={`empty-${i}`} className="text-gray-300" />);
    }

    return stars;
  };

  if (status === "loading") {
    return <Loader />;
  }

  if (status === "failed") {
    return (
      <div className="container mx-auto px-4 pt-14 pb-8">
        <div className="text-center text-red-600">
          <p>Error loading product: {error}</p>
          <button
            onClick={() => dispatch(fetchProduct(id))}
            className="mt-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 pt-14 pb-8">
        <div className="text-center">
          <p className="text-gray-500 text-lg">Product not found</p>
          <button
            onClick={() => navigate("/products")}
            className="mt-4 bg-[#68a300] text-white px-4 py-2 rounded hover:bg-[#5f9600]"
          >
            Back to Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 pt-14 pb-8">
      <style>{SHAKE_ANIMATION_STYLES}</style>
      <div className="mx-auto w-full lg:w-[70%]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={
                  galleryItems[selectedImage]?.src || "/placeholder-product.jpg"
                }
                alt={product.name}
                className="w-full h-full object-cover"
                style={{
                  transform: `scale(${galleryItems[selectedImage]?.cropZoom || 1})`,
                  transformOrigin: "center center",
                }}
              />
            </div>

            {product.videoUrl ? (
              <video
                controls
                className="w-full rounded-lg border border-gray-200"
                src={resolveMediaUrl(product.videoUrl)}
              />
            ) : null}

            {/* Thumbnail Images */}
            {galleryItems.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {galleryItems.map((imageItem, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square overflow-hidden rounded border-2 ${
                      selectedImage === index
                        ? "border-green-500"
                        : "border-gray-200"
                    }`}
                  >
                    <img
                      src={imageItem.src}
                      alt={`${product.name} ${index + 1}`}
                      className="h-full w-full object-cover"
                      style={{
                        transform: `scale(${imageItem.cropZoom || 1})`,
                        transformOrigin: "center center",
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                {product.name}
              </h1>
              <div className="flex items-center space-x-2 mb-4">
                <div className="flex">
                  {renderStars(product.averageRating || 0)}
                </div>
                <span className="text-gray-600">
                  ({product.reviews?.length || 0} reviews)
                </span>
              </div>

              <div className="mb-4 flex items-center gap-3">
                <div className="text-2xl font-semibold text-gray-900">
                  Rs. {displayPrice.toFixed(2)}
                </div>
                {hasDiscount ? (
                  <>
                    <div className="text-base text-gray-400 line-through">
                      Rs. {listPrice.toFixed(2)}
                    </div>
                    <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
                      -{discountPercent}% OFF
                    </span>
                  </>
                ) : null}
              </div>

              {(product.subcategory ||
                product.brand ||
                (product.tags || []).length > 0) && (
                <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
                  {product.subcategory ? (
                    <span className="bg-gray-100 px-2.5 py-1 text-gray-700">
                      {product.subcategory}
                    </span>
                  ) : null}
                  {product.brand ? (
                    <span className="bg-blue-50 px-2.5 py-1 text-blue-700">
                      {product.brand}
                    </span>
                  ) : null}
                  {(product.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="bg-emerald-50 px-2.5 py-1 text-emerald-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Stock Status */}
            <div className="flex items-center space-x-2">
              <span
                className={`px-3 py-1 text-sm font-medium ${
                  product.stock > 0
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {product.stock > 0 ? "In-Stock" : "Out of Stock"}
              </span>
            </div>

            {/* Quantity Selector */}
            {product.stock > 0 && (
              <div className="flex items-center space-x-4">
                <span className="font-medium">Quantity:</span>
                <div className="flex items-center border border-gray-300">
                  <button
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                    className="px-3 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  >
                    -
                  </button>
                  <span className="px-4 py-2 border-x border-gray-300">
                    {quantity}
                  </span>
                  <button
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= product.stock}
                    className="px-3 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0 || isAdmin}
                className={`flex-1 bg-[#000000] text-white px-6 py-3 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 ${shakeButton ? 'shake-animate' : ''}`}
              >
                <FaShoppingCart />
                <span>Add to Cart</span>
              </button>

              <button
                onClick={handleToggleWishlist}
                className={`p-3 border ${
                  isWishlisted
                    ? "bg-red-50 border-red-200 text-red-600"
                    : "border-gray-300 text-gray-600 hover:bg-gray-50"
                }`}
              >
                <FaHeart className={isWishlisted ? "fill-current" : ""} />
              </button>

              <button
                onClick={handleShare}
                className="p-3 border border-gray-300 text-gray-600 hover:bg-gray-50"
              >
                <FaShare />
              </button>
            </div>

            {/* Product Details */}
            <div className="border-t pt-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-600">Category:</span>
                  <p className="capitalize">{product.category}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">SKU:</span>
                  <p>{product.sku || "N/A"}</p>
                </div>
                {product.barcode ? (
                  <div>
                    <span className="font-medium text-gray-600">Barcode:</span>
                    <p>{product.barcode}</p>
                  </div>
                ) : null}
              </div>

              {product.attributes && (
                <div className="mt-6">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                    Specifications
                  </h4>
                  <div className="mt-2 grid grid-cols-1 gap-2 text-sm text-gray-700 sm:grid-cols-2">
                    {Object.entries(product.attributes)
                      .filter(
                        ([, value]) =>
                          value !== "" && value !== null && value !== undefined,
                      )
                      .map(([key, value]) => (
                        <div
                          key={key}
                          className="rounded-md bg-gray-50 px-3 py-2"
                        >
                          <span className="font-medium capitalize">
                            {key.replace(/([A-Z])/g, " $1")}:
                          </span>
                          <span>{String(value)}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {product.shipping && (
                <div className="mt-6 border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                    Shipping
                  </h4>
                  <div className="mt-2">
                    {Number(product.shipping.weight) > 0 && (
                      <p>
                        Weight: {Number(product.shipping.weight).toFixed(2)} kg
                      </p>
                    )}
                    {[
                      product.shipping.length,
                      product.shipping.width,
                      product.shipping.height,
                    ].some((dimension) => Number(dimension) > 0) && (
                      <p>
                        Dimensions:{" "}
                        {Number(product.shipping.length || 0).toFixed(2)} x{" "}
                        {Number(product.shipping.width || 0).toFixed(2)} x{" "}
                        {Number(product.shipping.height || 0).toFixed(2)}
                      </p>
                    )}
                    <p>
                      {product.shipping.freeShipping
                        ? "Free Shipping"
                        : "Shipping charges may apply"}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                  Product Details
                </h4>
                {briefDescriptionPoints.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                    {briefDescriptionPoints.map((point, index) => (
                      <li key={`brief-point-${index}`}>{point}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-gray-600">
                    {product.shortDescription || "N/A"}
                  </p>
                )}
              </div>
              <div className="mt-6 pt-4">
                <div className="mt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => toggleSection("faqs")}
                    className="flex w-full items-center justify-between border-0 py-4 text-left focus:outline-none"
                  >
                    <span className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                      FAQs
                    </span>
                    {expandedSections.faqs ? (
                      <FaChevronUp className="text-gray-500" />
                    ) : (
                      <FaChevronDown className="text-gray-500" />
                    )}
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${expandedSections.faqs ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4 text-sm text-gray-600">
                        {sanitizedFaqContent ? (
                          <div
                            className="prose prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2"
                            dangerouslySetInnerHTML={{
                              __html: sanitizedFaqContent,
                            }}
                          />
                        ) : (
                          <p>
                            Frequently asked questions will be available soon.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => toggleSection("reviews")}
                    className="flex w-full items-center justify-between border-0 py-4 text-left focus:outline-none"
                  >
                    <span className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                      Customer Reviews
                    </span>
                    {expandedSections.reviews ? (
                      <FaChevronUp className="text-gray-500" />
                    ) : (
                      <FaChevronDown className="text-gray-500" />
                    )}
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${expandedSections.reviews ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4 border-t border-gray-200 pt-6">
                        <div className="text-center">
                          <h4 className="text-4xl font-semibold text-gray-800">
                            Customer Reviews
                          </h4>
                          <div className="mt-2 flex items-center justify-center gap-2 text-gray-700">
                            <div className="flex">
                              {renderStars(averageReviewRating)}
                            </div>
                            <span>
                              {averageReviewRating.toFixed(2)} out of 5
                            </span>
                          </div>
                          <p className="mt-1 text-gray-600">
                            Based on {reviewCount} review
                            {reviewCount === 1 ? "" : "s"}
                          </p>

                          {!isAdmin ? (
                            <div className="mx-auto mt-6 max-w-xl">
                              <button
                                type="button"
                                onClick={openReviewForm}
                                disabled={!authChecked}
                                className="w-full bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                              >
                                Write a review
                              </button>
                            </div>
                          ) : null}
                        </div>

                        {showReviewForm && (
                          <form
                            className="mt-8 border-t border-gray-200 pt-6"
                            onSubmit={editingReviewId ? handleUpdateReview : handleSubmitReview}
                          >
                            <h5 className="text-center text-3xl font-semibold text-gray-800">
                              {editingReviewId ? "Edit your review" : "Write a review"}
                            </h5>

                            <div className="mt-6">
                              <label className="block text-xs font-medium uppercase tracking-wide text-gray-600">
                                Rating
                              </label>
                              <div className="mt-3 flex items-center justify-center gap-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={`select-star-${star}`}
                                    type="button"
                                    onClick={() =>
                                      handleReviewFieldChange("rating", star)
                                    }
                                    className="text-2xl"
                                  >
                                    {star <= reviewForm.rating ? (
                                      <FaStar className="text-yellow-400" />
                                    ) : (
                                      <FaRegStar className="text-gray-400" />
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="mt-6">
                              <label
                                htmlFor="reviewTitle"
                                className="block text-center text-xs font-medium uppercase tracking-wide text-gray-600"
                              >
                                Review Title (Optional)
                              </label>
                              <input
                                id="reviewTitle"
                                type="text"
                                value={reviewForm.title || ""}
                                onChange={(e) =>
                                  handleReviewFieldChange(
                                    "title",
                                    e.target.value,
                                  )
                                }
                                className="mt-3 block w-full border border-gray-300 px-3 py-2 text-sm text-gray-700"
                                placeholder="Summary of your review..."
                                maxLength="100"
                              />
                            </div>

                            <div className="mt-6">
                              <label
                                htmlFor="reviewContent"
                                className="block text-center text-xs font-medium uppercase tracking-wide text-gray-600"
                              >
                                Review Content
                              </label>
                              <textarea
                                id="reviewContent"
                                rows="5"
                                value={reviewForm.content}
                                onChange={(e) =>
                                  handleReviewFieldChange(
                                    "content",
                                    e.target.value,
                                  )
                                }
                                className="mt-3 block w-full border border-gray-300 px-3 py-2 text-sm text-gray-700"
                                placeholder="Start writing here..."
                              />
                            </div>

                            <div className="mt-6">
                              <label className="block text-xs font-medium uppercase tracking-wide text-gray-600">
                                Picture/Video (Optional)
                              </label>
                              <label className="mt-3 flex h-28 w-28 cursor-pointer items-center justify-center border border-gray-300 text-gray-500 hover:bg-gray-50">
                                <input
                                  type="file"
                                  accept={
                                    isAuthenticated
                                      ? "image/*,video/*"
                                      : "image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime"
                                  }
                                  className="hidden"
                                  onChange={handleReviewImageChange}
                                />
                                <FaUpload className="text-3xl" />
                              </label>
                              {reviewImageName ? (
                                <p className="mt-2 text-xs text-gray-500">
                                  Selected: {reviewImageName}
                                </p>
                              ) : null}
                              {!isAuthenticated && (
                                <p className="mt-2 text-xs text-gray-500">
                                  JPEG, PNG, GIF, WebP, MP4, WebM or MOV.
                                  Images: up to 10 MB (GIFs: 30 MB); videos:
                                  up to 30 MB.
                                </p>
                              )}
                            </div>

                            <p className="mt-6 text-center text-xs leading-5 text-gray-500">
                              {isAuthenticated
                                ? "Your account name will be displayed publicly with your review. We'll only contact you about the review if necessary. "
                                : "Your review will be displayed anonymously. "}
                              By submitting your review, you agree to our terms,
                              privacy and content policies.
                            </p>

                            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                              <button
                                type="button"
                                onClick={() => {
                                  resetReviewForm();
                                  setShowReviewForm(false);
                                  setEditingReviewId(null);
                                }}
                                className="border border-gray-800 px-6 py-3 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                              >
                                Cancel review
                              </button>
                              <button
                                type="submit"
                                disabled={submittingReview}
                                className="bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                              >
                                {submittingReview
                                  ? editingReviewId ? "Updating..." : "Submitting..."
                                  : editingReviewId ? "Update Review" : "Submit Review"}
                              </button>
                            </div>
                          </form>
                        )}

                        <div className="mt-8 border-y border-gray-200 py-2">
                          <span className="px-4 py-2 text-sm text-gray-900">
                            Reviews ({reviewCount})
                          </span>
                        </div>

                        <div className="mt-6">
                          <p className="mb-4 text-sm text-gray-700">
                            Most Recent
                          </p>
                          <div className="space-y-6">
                            {sortedReviews.length > 0 ? (
                              sortedReviews.map((review, index) => {
                                const rawComment = String(
                                  review?.comment || "",
                                ).trim();
                                const parsedReview = review?.title
                                  ? parseReviewContent(
                                      `${review.title}\n${rawComment}`,
                                    )
                                  : { title: "", body: rawComment };

                                return (
                                  <div
                                    key={review?._id || `review-${index}`}
                                    className="border-t border-gray-200 pt-4"
                                  >
                                    <div className="mb-2 flex items-center justify-between">
                                      <div className="flex">
                                        {renderStars(review?.rating || 0)}
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <span className="text-xs text-gray-500">
                                          {formatReviewDate(review?.createdAt)}
                                        </span>
                                        {(isAuthenticated &&
                                          user &&
                                          (review?.user?._id === user._id ||
                                            isAdmin)) ||
                                        (!isAuthenticated &&
                                          isGuestReviewOwner(review._id)) ? (
                                          <div className="flex gap-2">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleEditReview(review)
                                              }
                                              className="text-gray-500 hover:text-gray-700 transition-colors"
                                              title="Edit review"
                                            >
                                              <FaEdit className="text-sm" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleDeleteReview(review._id)
                                              }
                                              className="text-gray-500 hover:text-red-600 transition-colors"
                                              title="Delete review"
                                            >
                                              <FaTrash className="text-sm" />
                                            </button>
                                          </div>
                                        ) : null}
                                      </div>
                                    </div>

                                    <div className="mb-2 flex items-center gap-3 text-sm text-gray-700">
                                      <span class="font-semibold text-gray-800">
                                        {review?.displayName?.trim() ||
                                          [
                                            review?.user?.firstName,
                                            review?.user?.lastName,
                                          ]
                                            .filter(Boolean)
                                            .join(" ") ||
                                          review?.user?.name ||
                                          "Anonymous"}
                                      </span>
                                      {review?.user && (
                                        <span title="Verified">
                                          <MdVerified
                                            className="text-base text-blue-500"
                                            aria-hidden="true"
                                          />
                                          <span className="sr-only">Verified</span>
                                        </span>
                                      )}
                                    </div>

                                    {parsedReview.title && (
                                      <p className="font-semibold text-gray-800">
                                        {parsedReview.title}
                                      </p>
                                    )}
                                    <p className="mt-1 whitespace-pre-line text-gray-700 ml-4">
                                      {parsedReview.body || rawComment}
                                    </p>
                                    {review?.media?.url ? (
                                      review?.media?.mediaType === "video" ? (
                                        <video
                                          className="mt-3 max-h-64 w-full rounded border border-gray-200"
                                          controls
                                          src={resolveMediaUrl(review.media.url)}
                                        />
                                      ) : (
                                        <img
                                          className="mt-3 max-h-64 rounded border border-gray-200"
                                          src={resolveMediaUrl(review.media.url)}
                                          alt={parsedReview.title || "Review media"}
                                        />
                                      )
                                    ) : null}
                                  </div>
                                );
                              })
                            ) : (
                              <p className="text-sm text-gray-600">
                                No customer reviews yet.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-b border-gray-200">
                  <button
                    type="button"
                    onClick={() => toggleSection("quality")}
                    className="flex w-full items-center justify-between border-0 py-4 text-left focus:outline-none"
                  >
                    <span className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                      Our Quality Promise
                    </span>
                    {expandedSections.quality ? (
                      <FaChevronUp className="text-gray-500" />
                    ) : (
                      <FaChevronDown className="text-gray-500" />
                    )}
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${expandedSections.quality ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4 text-sm text-gray-600">
                        {qualityPromiseParagraph ||
                          "Every batch is produced with strict quality checks for purity, consistency, and safety."}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 ? (
          <div className="mt-12 border-t border-gray-200 pt-8">
            <h2 className="text-xl font-semibold text-gray-900">
              Related Products
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard
                  key={relatedProduct._id}
                  product={relatedProduct}
                  viewMode="compact"
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default ProductDetail;
