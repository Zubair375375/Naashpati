import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  MdShield,
  MdLocalShipping,
  MdCalendarToday,
  MdMonetizationOn,
  MdAdd,
  MdRemove,
} from "react-icons/md";
import { FaSeedling } from "react-icons/fa";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import {
  fetchCategories,
  selectCategories,
} from "../store/slices/productSlice";
import {
  fetchHeroBadges,
  selectHeroBadges,
  selectHeroGenderImages,
} from "../store/slices/heroBadgeSlice";
import {
  fetchSaleOffers,
  selectSaleOffers,
} from "../store/slices/saleOfferSlice";
import ProductCard from "../components/ProductCard";
import api from "../api/axios";
import { resolveMediaUrl } from "../utils/mediaUrl";

const BADGE_MARQUEE_STYLE = `
@keyframes heroBadgesMarquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

.hero-badge-marquee-track {
  display: flex;
  width: max-content;
  will-change: transform;
  animation: heroBadgesMarquee 24s linear infinite;
}
`;

const LATEST_PRODUCTS_BATCH_SIZE = 4;
const LENSES_PRODUCTS_BATCH_SIZE = 4;

const MOBILE_CARD_CLASS =
  "group relative block h-[250px] min-h-[250px] w-full max-w-full overflow-hidden border border-[#e5e5e5] bg-[#f2f2f2]";

const HOME_FAQS = [
  {
    question: "How can I customize my lens package?",
    answer:
      "You can choose lens type, power options, and add-ons on the product details page before adding to cart.",
  },
  {
    question: "Can I reorder my previous items?",
    answer:
      "Yes. Visit your account orders page and use the reorder action to place the same items again quickly.",
  },
  {
    question: "Can I restrict access to specific products?",
    answer:
      "Selected products can be set as private or member-only through catalog settings in the admin dashboard.",
  },
  {
    question: "Does the product page show key details clearly?",
    answer:
      "Yes. Each product page includes highlights, pricing, ratings, stock, and shipping-related information.",
  },
  {
    question: "How can I contact support for order help?",
    answer:
      "Use the contact page or order support options from your account dashboard for quick assistance.",
  },
];

const isValidHexColor = (value) =>
  /^#[0-9a-fA-F]{6}$/.test(String(value || ""));

const hexToRgba = (hexColor, alpha) => {
  const safeHex = isValidHexColor(hexColor) ? hexColor : "#000000";
  const normalizedAlpha = Math.max(0, Math.min(1, Number(alpha) || 0));

  const red = Number.parseInt(safeHex.slice(1, 3), 16);
  const green = Number.parseInt(safeHex.slice(3, 5), 16);
  const blue = Number.parseInt(safeHex.slice(5, 7), 16);

  return `rgba(${red}, ${green}, ${blue}, ${normalizedAlpha})`;
};

const Home = () => {
  const dispatch = useDispatch();
  const categories = useSelector(selectCategories);
  const heroCertificateBadges = useSelector(selectHeroBadges);
  const heroGenderImages = useSelector(selectHeroGenderImages);
  const saleOffers = useSelector(selectSaleOffers);
  const [latestProducts, setLatestProducts] = useState([]);
  const [shopOurInstagramItems, setShopOurInstagramItems] = useState([]);
  const [newArrivalItems, setNewArrivalItems] = useState([]);
  const [activeCategoryTab, setActiveCategoryTab] = useState("new-arrival");
  const [visibleLatestProductCount, setVisibleLatestProductCount] = useState(
    LATEST_PRODUCTS_BATCH_SIZE,
  );
  const [latestProductsLoading, setLatestProductsLoading] = useState(false);
  const [lensesProducts, setLensesProducts] = useState([]);
  const [visibleLensesProductCount, setVisibleLensesProductCount] = useState(
    LENSES_PRODUCTS_BATCH_SIZE,
  );
  const [lensesProductsLoading, setLensesProductsLoading] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [saleSlideIndex, setSaleSlideIndex] = useState(0);
  const [isSaleSlideAnimating, setIsSaleSlideAnimating] = useState(true);
  const [mobileReviewsExpanded, setMobileReviewsExpanded] = useState(false);
  const [tabletReviewsExpanded, setTabletReviewsExpanded] = useState(false);
  const categoryScrollRef = useRef(null);
  const saleResetInProgressRef = useRef(false);
  const API_URL = import.meta.env.VITE_API_URL || "/api";

  const femaleCollectionImage =
    resolveMediaUrl(heroGenderImages?.female) ||
    "/images/banners/hero_banner1.jpg";
  const maleCollectionImage =
    resolveMediaUrl(heroGenderImages?.male) ||
    "/images/banners/hero_banner1.jpg";
  const chromaSectionImage =
    resolveMediaUrl(heroGenderImages?.chroma) ||
    "/assets/logos/pexels-cottonbro-8718335.jpg";

  useEffect(() => {
    dispatch(fetchCategories({ force: true }));
    dispatch(fetchHeroBadges());
    dispatch(fetchSaleOffers());
  }, [dispatch]);

  useEffect(() => {
    saleResetInProgressRef.current = false;
    setSaleSlideIndex(saleOffers.length > 1 ? 1 : 0);
    setIsSaleSlideAnimating(true);
  }, [saleOffers.length]);

  useEffect(() => {
    if (!saleOffers.length || saleOffers.length === 1) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (saleResetInProgressRef.current) {
        return;
      }

      setSaleSlideIndex((previousIndex) => previousIndex + 1);
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [saleOffers]);

  const handleSaleSlideTransitionEnd = () => {
    if (saleOffers.length <= 1) {
      return;
    }

    const lastIndex = saleOffers.length + 1;

    if (saleSlideIndex === lastIndex) {
      saleResetInProgressRef.current = true;
      setIsSaleSlideAnimating(false);
      setSaleSlideIndex(1);

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setIsSaleSlideAnimating(true);
          saleResetInProgressRef.current = false;
        });
      });
      return;
    }

    if (saleSlideIndex === 0) {
      saleResetInProgressRef.current = true;
      setIsSaleSlideAnimating(false);
      setSaleSlideIndex(saleOffers.length);

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setIsSaleSlideAnimating(true);
          saleResetInProgressRef.current = false;
        });
      });
    }
  };

  useEffect(() => {
    let isMounted = true;
    api
      .get("/new-arrival-items")
      .then((response) => {
        if (isMounted) {
          setNewArrivalItems(
            Array.isArray(response.data?.data) ? response.data.data : [],
          );
        }
      })
      .catch(() => {
        if (isMounted) setNewArrivalItems([]);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchHomeSections = async () => {
      try {
        setLatestProductsLoading(true);
        setLensesProductsLoading(true);
        const [allProductsResponse, latestResponse, lensesResponse] =
          await Promise.all([
            api.get("/products?limit=100&page=1"),
            api.get("/products?newArrival=true&sort=newest&limit=100&page=1"),
            api.get("/products?lenses=true&sort=newest&limit=100&page=1"),
          ]);
        if (isMounted) {
          const allProducts = Array.isArray(allProductsResponse.data?.data)
            ? allProductsResponse.data.data
            : [];
          const galleryItems = allProducts
            .filter((product) => product?.instagramPicture)
            .map((product) => ({
              image: product.instagramPicture,
              productId: product._id,
              productSlug: product.slug || "",
            }))
            .filter((item) => item.image && item.productId);

          const uniqueGalleryItems = Array.from(
            new Map(galleryItems.map((item) => [item.image, item])).values(),
          );

          setLatestProducts(
            Array.isArray(latestResponse.data?.data)
              ? latestResponse.data.data
              : [],
          );
          setLensesProducts(
            Array.isArray(lensesResponse.data?.data)
              ? lensesResponse.data.data
              : [],
          );
          setShopOurInstagramItems(uniqueGalleryItems);
          setVisibleLatestProductCount(LATEST_PRODUCTS_BATCH_SIZE);
          setVisibleLensesProductCount(LENSES_PRODUCTS_BATCH_SIZE);
        }
      } catch {
        if (isMounted) {
          setLatestProducts([]);
          setLensesProducts([]);
        }
      } finally {
        if (isMounted) {
          setLatestProductsLoading(false);
          setLensesProductsLoading(false);
        }
      }
    };

    fetchHomeSections();

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleLatestProducts = latestProducts.slice(
    0,
    visibleLatestProductCount,
  );
  const canLoadMoreLatestProducts =
    visibleLatestProductCount < latestProducts.length;
  const visibleLensesProducts = lensesProducts.slice(
    0,
    visibleLensesProductCount,
  );
  const canLoadMoreLensesProducts =
    visibleLensesProductCount < lensesProducts.length;
  const filteredHomeCategories = categories.filter((category) => {
    const value = String(category.value || "")
      .trim()
      .toLowerCase();
    return value !== "male-collection" && value !== "female-collection";
  });
  const isCategoryRowCentered = filteredHomeCategories.length <= 4;

  const scrollCategories = (direction) => {
    const element = categoryScrollRef.current;
    if (!element) {
      return;
    }

    element.scrollBy({
      left: direction * 360,
      behavior: "smooth",
    });
  };

  const activeSaleOfferIndex =
    saleOffers.length <= 1
      ? 0
      : (saleSlideIndex - 1 + saleOffers.length) % saleOffers.length;
  const activeSaleOffer = saleOffers[activeSaleOfferIndex] || null;
  const activeSaleOfferProduct =
    Array.isArray(activeSaleOffer?.products) &&
    activeSaleOffer.products.length > 0
      ? activeSaleOffer.products[0]
      : null;
  const activeSaleOfferProductId =
    typeof activeSaleOfferProduct === "string"
      ? activeSaleOfferProduct
      : activeSaleOfferProduct?._id ||
        activeSaleOffer?.productId ||
        activeSaleOffer?.product?._id ||
        "";
  const activeSaleOfferProductSlug =
    typeof activeSaleOfferProduct === "string"
      ? ""
      : activeSaleOfferProduct?.slug || activeSaleOffer?.product?.slug || "";
  const activeSaleOfferId = String(
    activeSaleOffer?._id || activeSaleOffer?.slug || "",
  ).trim();
  const saleNameColor =
    activeSaleOffer?.saleNameColor &&
    /^#[0-9a-fA-F]{6}$/.test(activeSaleOffer.saleNameColor)
      ? activeSaleOffer.saleNameColor
      : "#000000";
  const productNameColor =
    activeSaleOffer?.productNameColor &&
    /^#[0-9a-fA-F]{6}$/.test(activeSaleOffer.productNameColor)
      ? activeSaleOffer.productNameColor
      : "#393939";
  const productDescriptionColor =
    activeSaleOffer?.productDescriptionColor &&
    /^#[0-9a-fA-F]{6}$/.test(activeSaleOffer.productDescriptionColor)
      ? activeSaleOffer.productDescriptionColor
      : "#383838";
  const activeSaleOfferLink = activeSaleOfferProductId
    ? `/products/${activeSaleOfferProductSlug || activeSaleOfferProductId}`
    : activeSaleOfferId
      ? `/sales/${activeSaleOfferId}`
      : "/";
  const saleCarouselSlides =
    saleOffers.length > 1
      ? [saleOffers[saleOffers.length - 1], ...saleOffers, saleOffers[0]]
      : saleOffers;

  return (
    <div className="min-h-screen">
      {saleOffers.length > 0 && (
        <section className="bg-white py-0">
          <div className="overflow-hidden bg-white">
            <Link
              to={activeSaleOfferLink}
              className="group block"
              aria-label={`Open ${activeSaleOffer?.saleName || activeSaleOffer?.name || "sale offer"}`}
            >
              <div className="relative h-[180px] w-full overflow-hidden bg-white shadow-[0_2px_14px_rgba(0,0,0,0.04)] sm:h-[430px] md:h-[560px] lg:h-[86vh]">
                <div
                  className={`flex h-full w-full ${
                    isSaleSlideAnimating
                      ? "transition-transform duration-700 ease-in-out"
                      : ""
                  }`}
                  style={{ transform: `translateX(-${saleSlideIndex * 100}%)` }}
                  onTransitionEnd={handleSaleSlideTransitionEnd}
                >
                  {saleCarouselSlides.map((offer, index) => {
                    const shadowColor = isValidHexColor(offer?.shadowColor)
                      ? offer.shadowColor
                      : "#000000";
                    const parsedOpacity = Number(offer?.shadowOpacity);
                    const shadowOpacity = Number.isFinite(parsedOpacity)
                      ? Math.max(0, Math.min(100, parsedOpacity))
                      : 35;

                    return (
                      <div
                        key={`${offer._id || "sale-offer"}-${index}`}
                        className="relative h-full w-full shrink-0"
                      >
                        <img
                          src={resolveMediaUrl(offer?.banner)}
                          alt={offer?.saleName || offer?.name || "Sale offer"}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        {Boolean(offer?.enableShadow) && (
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              backgroundColor: hexToRgba(
                                shadowColor,
                                shadowOpacity / 100,
                              ),
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="absolute inset-0 z-10 flex items-center justify-start p-2 text-[#383838] sm:items-center sm:p-8 lg:p-12">
                  <div className="w-full max-w-[360px] text-left sm:max-w-3xl">
                    <p
                      className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] sm:mb-2 sm:text-base"
                      style={{ color: saleNameColor }}
                    >
                      {activeSaleOffer?.saleName ||
                        activeSaleOffer?.name ||
                        "Sale Offer"}
                    </p>
                    <h3
                      className="text-[1.2rem] font-black uppercase leading-[0.95] tracking-[-0.06em] sm:text-4xl sm:leading-normal lg:text-5xl"
                      style={{ color: productNameColor }}
                    >
                      {activeSaleOffer?.productName || "Featured Product"}
                    </h3>
                    {activeSaleOffer?.productDescription && (
                      <p
                        className="mx-0 mt-1 line-clamp-1 max-w-lg text-[0.75rem] leading-[1.2] sm:mt-3 sm:line-clamp-none sm:text-xl sm:leading-normal lg:text-[1.9rem]"
                        style={{ color: productDescriptionColor }}
                      >
                        {activeSaleOffer.productDescription}
                      </p>
                    )}

                    <div className="hidden w-full max-w-[320px] gap-2 sm:mt-5 sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:gap-3">
                      <Link
                        to="/products?gender-category=male-collection"
                        className="inline-flex min-w-0 flex-1 items-center justify-center rounded-full bg-[#111111] px-2 py-2 text-[11px] font-semibold text-white transition hover:bg-[#2a2a2a] sm:w-auto sm:flex-none sm:px-9 sm:py-5 sm:text-lg"
                      >
                        Explore Men&apos;s
                      </Link>
                      <Link
                        to="/products?gender-category=female-collection"
                        className="inline-flex min-w-0 flex-1 items-center justify-center rounded-full border border-[#111111]/20 bg-white/80 px-2 py-2 text-[11px] font-semibold text-[#111111] backdrop-blur-sm transition hover:bg-white sm:w-auto sm:flex-none sm:px-9 sm:py-5 sm:text-lg"
                      >
                        Explore Women&apos;s
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center justify-center gap-2 px-3 py-1.5">
                  {saleOffers.map((offer, index) => (
                    <span
                      key={`${offer._id}-dot`}
                      className={`h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
                        index === activeSaleOfferIndex
                          ? "border-[#1d1d1d] bg-[#1d1d1d]"
                          : "border-[#1d1d1d] bg-transparent"
                      }`}
                      aria-label={`Slide ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            </Link>
          </div>
        </section>
      )}

      <section className="bg-white pb-10 pt-2">
        <div className="mb-6 w-full">
          <div className="mt-2 flex items-center justify-center gap-8 sm:gap-12">
            <button
              type="button"
              onClick={() => setActiveCategoryTab("new-arrival")}
              className={`relative pb-3 text-sm font-black uppercase tracking-[0.08em] transition sm:text-base ${
                activeCategoryTab === "new-arrival"
                  ? "text-[#1f1f1f]"
                  : "text-[#1f1f1f]/70"
              }`}
            >
              New Arrivals
              {activeCategoryTab === "new-arrival" && (
                <span className="absolute -bottom-0.5 left-0 h-[3px] w-full bg-[#1f1f1f]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveCategoryTab("categories")}
              className={`relative pb-3 text-sm font-black uppercase tracking-[0.08em] transition sm:text-base ${
                activeCategoryTab === "categories"
                  ? "text-[#1f1f1f]"
                  : "text-[#1f1f1f]/70"
              }`}
            >
              Categories
              {activeCategoryTab === "categories" && (
                <span className="absolute -bottom-0.5 left-0 h-[3px] w-full bg-[#1f1f1f]" />
              )}
            </button>
          </div>
          <div className="mt-2 h-px w-full bg-[#d4d4d4]" />
        </div>

        <div className="mx-auto max-w-[1700px] px-0 mb-2 sm:px-1">
          {activeCategoryTab === "categories" ? (
            <>
              <div className="grid grid-cols-2 gap-2 px-2 pb-2 pt-1 sm:hidden">
                {filteredHomeCategories.map((category) => (
                  <Link
                    key={category.value}
                    to={`/products?category=${category.value}`}
                    className={MOBILE_CARD_CLASS}
                    aria-label={`Open ${category.name}`}
                  >
                    <div className="absolute inset-0">
                      {category.image ? (
                        <img
                          src={resolveMediaUrl(category.image)}
                          alt={category.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#c7d7b5] to-[#8da86d]">
                          <FaSeedling className="text-6xl text-white/80" />
                        </div>
                      )}
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <div className="relative flex h-full flex-col justify-end p-5 pl-3 sm:p-6 sm:pl-6">
                      <div className="space-y-1.5 sm:space-y-3">
                        <h3 className="text-[1.05rem] font-black leading-[0.95] tracking-[-0.06em] text-white sm:text-[1.8rem]">
                          {category.name}
                        </h3>
                      </div>

                      <button
                        type="button"
                        className="mt-3 inline-flex w-fit items-center justify-center rounded-full bg-white px-3 py-2 text-[0.72rem] font-semibold text-[#1f1f1f] shadow-md transition hover:bg-[#f1f1f1] sm:mt-5 sm:px-5 sm:py-3 sm:text-sm"
                      >
                        Shop Now
                      </button>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="hidden grid-cols-2 gap-2 px-2 pb-2 pt-1 sm:grid sm:px-3 min-[1367px]:hidden">
                {filteredHomeCategories.map((category) => (
                  <Link
                    key={category.value}
                    to={`/products?category=${category.value}`}
                    className="group relative block h-[360px] overflow-hidden border border-[#e5e5e5] bg-[#f2f2f2] md:h-[430px]"
                    aria-label={`Open ${category.name}`}
                  >
                    <div className="absolute inset-0">
                      {category.image ? (
                        <img
                          src={resolveMediaUrl(category.image)}
                          alt={category.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#c7d7b5] to-[#8da86d]">
                          <FaSeedling className="text-6xl text-white/80" />
                        </div>
                      )}
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <div className="relative flex h-full flex-col justify-end p-5 sm:p-6">
                      <div className="space-y-3">
                        <h3 className="text-[1.35rem] font-black leading-[0.95] tracking-[-0.06em] text-white md:text-[1.7rem]">
                          {category.name}
                        </h3>
                      </div>

                      <button
                        type="button"
                        className="mt-5 inline-flex w-fit items-center justify-center rounded-full bg-white px-4 py-2 text-[0.8rem] font-semibold text-[#1f1f1f] shadow-md transition hover:bg-[#f1f1f1] md:px-5 md:py-3 md:text-sm"
                      >
                        Shop Now
                      </button>
                    </div>
                  </Link>
                ))}
              </div>

              <div
                className={`hidden snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-2 px-2 pb-2 pt-1 min-[1367px]:flex min-[1367px]:px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                  isCategoryRowCentered ? "justify-center" : "justify-start"
                }`}
              >
                {filteredHomeCategories.map((category) => (
                  <Link
                    key={category.value}
                    to={`/products?category=${category.value}`}
                    className="group relative block h-[430px] w-[280px] shrink-0 snap-start overflow-hidden border border-[#e5e5e5] bg-[#f2f2f2] sm:h-[500px] sm:w-[355px] md:w-[385px] lg:h-[580px] lg:w-[395px]"
                    aria-label={`Open ${category.name}`}
                  >
                    <div className="absolute inset-0">
                      {category.image ? (
                        <img
                          src={resolveMediaUrl(category.image)}
                          alt={category.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#c7d7b5] to-[#8da86d]">
                          <FaSeedling className="text-6xl text-white/80" />
                        </div>
                      )}
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <div className="relative flex h-full flex-col justify-end p-5 sm:p-6">
                      <div className="space-y-3">
                        <h3 className="text-[1.05rem] font-black leading-[0.95] tracking-[-0.06em] text-white sm:text-[1.8rem] md:text-[2rem]">
                          {category.name}
                        </h3>
                      </div>

                      <button
                        type="button"
                        className="mt-5 inline-flex w-fit items-center justify-center rounded-full bg-white px-3 py-2 text-[0.72rem] font-semibold text-[#1f1f1f] shadow-md transition hover:bg-[#f1f1f1] sm:px-5 sm:py-3 sm:text-sm"
                      >
                        Shop Now
                      </button>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <div className="mx-auto max-w-[1700px] px-0 mb-2 sm:px-1">
              {newArrivalItems.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-2 px-2 pb-2 pt-1 sm:hidden">
                    {newArrivalItems.slice(0, 4).map((item) => {
                      const product = latestProducts.find(
                        (entry) => entry._id === item.productId,
                      );
                      const targetProduct = product || { _id: item.productId };

                      return (
                        <Link
                          key={item._id}
                          to={`/products/${targetProduct.slug || targetProduct._id}`}
                          className={MOBILE_CARD_CLASS}
                          aria-label={item.title || "New arrival product"}
                        >
                          <div className="absolute inset-0">
                            <img
                              src={resolveMediaUrl(item.image)}
                              alt={item.title || "New arrival"}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                          <div className="relative flex h-full flex-col justify-end p-5 pl-3 sm:p-6 sm:pl-6">
                            <div className="space-y-1.5 sm:space-y-3">
                              <h3 className="text-[1rem] font-black leading-[0.95] tracking-[-0.06em] text-white sm:text-[1.7rem]">
                                {item.title ||
                                  targetProduct.name ||
                                  "Featured Product"}
                              </h3>
                            </div>

                            <button
                              type="button"
                              className="mt-3 inline-flex w-fit items-center justify-center rounded-full bg-white px-3 py-2 text-[0.72rem] font-semibold text-[#1f1f1f] shadow-md transition hover:bg-[#f1f1f1] sm:mt-5 sm:px-5 sm:py-3 sm:text-sm"
                            >
                              Shop Now
                            </button>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="hidden grid-cols-2 gap-2 px-2 pb-2 pt-1 sm:grid sm:px-3 min-[1367px]:hidden">
                    {newArrivalItems.slice(0, 4).map((item) => {
                      const product = latestProducts.find(
                        (entry) => entry._id === item.productId,
                      );
                      const targetProduct = product || { _id: item.productId };

                      return (
                        <Link
                          key={item._id}
                          to={`/products/${targetProduct.slug || targetProduct._id}`}
                          className="group relative block h-[360px] overflow-hidden border border-[#e5e5e5] bg-[#f2f2f2] md:h-[430px]"
                          aria-label={item.title || "New arrival product"}
                        >
                          <div className="absolute inset-0">
                            <img
                              src={resolveMediaUrl(item.image)}
                              alt={item.title || "New arrival"}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                          <div className="relative flex h-full flex-col justify-end p-5 sm:p-6">
                            <div className="space-y-3">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
                                New Arrival
                              </p>
                              <h3 className="text-[1.2rem] font-black leading-[0.95] tracking-[-0.06em] text-white md:text-[1.55rem]">
                                {item.title ||
                                  targetProduct.name ||
                                  "Featured Product"}
                              </h3>
                            </div>

                            <button
                              type="button"
                              className="mt-5 inline-flex w-fit items-center justify-center rounded-full bg-white px-4 py-2 text-[0.8rem] font-semibold text-[#1f1f1f] shadow-md transition hover:bg-[#f1f1f1] md:px-5 md:py-3 md:text-sm"
                            >
                              Shop Now
                            </button>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="hidden snap-x snap-mandatory justify-center gap-2.5 overflow-x-auto scroll-px-2 pb-0 pt-1 min-[1367px]:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {newArrivalItems.slice(0, 4).map((item) => {
                      const product = latestProducts.find(
                        (entry) => entry._id === item.productId,
                      );
                      const targetProduct = product || { _id: item.productId };

                      return (
                        <Link
                          key={item._id}
                          to={`/products/${targetProduct.slug || targetProduct._id}`}
                          className="group relative block h-[430px] w-[280px] shrink-0 snap-start overflow-hidden border border-[#e5e5e5] bg-[#f2f2f2] sm:h-[500px] sm:w-[355px] md:w-[385px] lg:h-[580px] lg:w-[395px]"
                          aria-label={item.title || "New arrival product"}
                        >
                          <div className="absolute inset-0">
                            <img
                              src={resolveMediaUrl(item.image)}
                              alt={item.title || "New arrival"}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                          <div className="relative flex h-full flex-col justify-end p-5 sm:p-6">
                            <div className="space-y-3">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
                                New Arrival
                              </p>
                              <h3 className="text-[1rem] font-black leading-[0.95] tracking-[-0.06em] text-white sm:text-[1.7rem] md:text-[1.95rem]">
                                {item.title ||
                                  targetProduct.name ||
                                  "Featured Product"}
                              </h3>
                            </div>

                            <button
                              type="button"
                              className="mt-5 inline-flex w-fit items-center justify-center rounded-full bg-white px-3 py-2 text-[0.72rem] font-semibold text-[#1f1f1f] shadow-md transition hover:bg-[#f1f1f1] sm:px-5 sm:py-3 sm:text-sm"
                            >
                              Shop Now
                            </button>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </>
              ) : latestProducts.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {latestProducts.slice(0, 4).map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      viewMode="trending"
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d4d4d4] bg-[#fafafa] px-6 py-10 text-center text-sm text-[#555]">
                  No new arrivals yet.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="mt-4 mb-10 bg-[#EEFFDE] px-5 pb-12 pt-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px]">
          <div className="mb-7 flex items-center gap-2 text-[0.9rem] font-semibold uppercase tracking-[0.12em] text-[#171717] sm:text-[1rem]">
            <span className="text-[#d4a63a]">★★★★★</span>
            <span>4.9 from 20,000+ reviews</span>
          </div>

          <h2 className="max-w-[900px] text-[2rem] font-black uppercase leading-[0.96] tracking-[-0.08em] text-[#171717] sm:text-[3.2rem] lg:text-[4rem]">
            Real People <span className="text-[#68a300]">.</span>
            <br />
            <span className="text-[#68a300]">Genuine Reviews</span>{" "}
            <span className="text-black">.</span>
          </h2>

          <div className="mt-8 hidden gap-5 sm:grid lg:grid-cols-3">
            <article className="rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)] sm:p-6">
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.1rem] font-medium leading-[1.4] text-[#171717] sm:text-[1.35rem]">
                “Bro amazing stuff yarrr.. You people make your own or what?”
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                <span>Imran</span>
                <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#171717]/60">Islamabad</span>
              </div>
            </article>

            <article
              className={`${tabletReviewsExpanded ? "block" : "hidden"} rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)] sm:p-6 lg:block`}
            >
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.1rem] font-medium leading-[1.4] text-[#171717] sm:text-[1.35rem]">
                “Bro cracked the rich stuff 🤣🤣”
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                <span>Osama</span>
                <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#171717]/60">Karachi</span>
              </div>
            </article>

            <article
              className={`${tabletReviewsExpanded ? "block" : "hidden"} rounded-[1.4rem] bg-[#1b1d20] p-5 text-[#f4f0eb] shadow-[0_2px_10px_rgba(23,23,23,0.12)] sm:p-6 lg:block`}
            >
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.1rem] font-medium leading-[1.4] sm:text-[1.35rem]">
                “Smooth kafi zada h, nice”
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#f4f0eb]/80">
                <span>Maha</span>
                <span className="rounded-full border border-[#f4f0eb]/20 bg-white/5 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#f4f0eb]/60">Islamabad</span>
              </div>
            </article>

            <article
              className={`${tabletReviewsExpanded ? "block" : "hidden"} rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)] sm:p-6 lg:block`}
            >
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.1rem] font-medium leading-[1.4] text-[#171717] sm:text-[1.35rem]">
                “Thank You! 😋”
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                <span>Obaid</span>
                <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#171717]/60">Peshawar</span>
              </div>
            </article>

            <article
              className={`${tabletReviewsExpanded ? "block" : "hidden"} rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)] sm:p-6 lg:block`}
            >
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.1rem] font-medium leading-[1.4] text-[#171717] sm:text-[1.35rem]">
                “I love it man.. its truely how i wanted my glasses”
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                <span>Zaid</span>
                <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#171717]/60">Peshawar</span>
              </div>
            </article>

            <article
              className={`${tabletReviewsExpanded ? "block" : "hidden"} rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)] sm:p-6 lg:block`}
            >
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.1rem] font-medium leading-[1.4] text-[#171717] sm:text-[1.35rem]">
                “Love your stuff, i mean it ❤️”
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                <span>Momina</span>
                <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#171717]/60">Lahore</span>
              </div>
            </article>
          </div>

          <button
            type="button"
            onClick={() => setTabletReviewsExpanded((value) => !value)}
            className="mt-3 hidden w-full items-center justify-center text-center text-[0.95rem] font-semibold text-[#171717]/70 sm:flex lg:hidden"
          >
            <span>{tabletReviewsExpanded ? "see less" : "see more"}</span>
            <span className="ml-1 text-base">
              {tabletReviewsExpanded ? "▴" : "▾"}
            </span>
          </button>

          <div className="mt-8 space-y-4 sm:hidden">
            <article className="rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)]">
              <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                ★★★★★
              </div>
              <p className="text-[1.05rem] font-medium leading-[1.45] text-[#171717]">
                “Bro amazing stuff yarrr.. You people make your own or what?”
              </p>
              <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                <span>Imran</span>
                <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                  Verified Buyer
                </span>
                <span className="text-[#171717]/60">Islamabad</span>
              </div>
            </article>

            {mobileReviewsExpanded && (
              <>
                <article className="rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)]">
                  <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                    ★★★★★
                  </div>
                  <p className="text-[1.05rem] font-medium leading-[1.45] text-[#171717]">
                    “Bro cracked the rich stuff 🤣🤣”
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                    <span>Osama</span>
                    <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                      Verified Buyer
                    </span>
                    <span className="text-[#171717]/60">Karachi</span>
                  </div>
                </article>

                <article className="rounded-[1.4rem] bg-[#1b1d20] p-5 text-[#f4f0eb] shadow-[0_2px_10px_rgba(23,23,23,0.12)]">
                  <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                    ★★★★★
                  </div>
                  <p className="text-[1.05rem] font-medium leading-[1.45]">
                    “Smooth kafi zada h, nice”
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#f4f0eb]/80">
                    <span>Maha</span>
                    <span className="rounded-full border border-[#f4f0eb]/20 bg-white/5 px-2 py-1">
                      Verified Buyer
                    </span>
                    <span className="text-[#f4f0eb]/60">Islamabad</span>
                  </div>
                </article>

                <article className="rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)]">
                  <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                    ★★★★★
                  </div>
                  <p className="text-[1.05rem] font-medium leading-[1.45] text-[#171717]">
                    “Thank You! 😋”
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                    <span>Obaid</span>
                    <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                      Verified Buyer
                    </span>
                    <span className="text-[#171717]/60">Peshawar</span>
                  </div>
                </article>

                <article className="rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)]">
                  <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                    ★★★★★
                  </div>
                  <p className="text-[1.05rem] font-medium leading-[1.45] text-[#171717]">
                    “I love it man.. its truely how i wanted my glasses”
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                    <span>Zaid</span>
                    <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                      Verified Buyer
                    </span>
                    <span className="text-[#171717]/60">Peshawar</span>
                  </div>
                </article>

                <article className="rounded-[1.4rem] bg-white p-5 shadow-[0_2px_10px_rgba(23,23,23,0.02)]">
                  <div className="mb-4 text-[#d4a63a] text-[1.1rem] tracking-[0.18em]">
                    ★★★★★
                  </div>
                  <p className="text-[1.05rem] font-medium leading-[1.45] text-[#171717]">
                    “Love your stuff, i mean it ❤️”
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                    <span>Momina</span>
                    <span className="rounded-full border border-[#171717]/20 bg-white/30 px-2 py-1">
                      Verified Buyer
                    </span>
                    <span className="text-[#171717]/60">Lahore</span>
                  </div>
                </article>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileReviewsExpanded((value) => !value)}
              className="mt-2 flex w-full items-center justify-center text-center text-[0.9rem] font-semibold text-[#171717]/70"
            >
              <span>{mobileReviewsExpanded ? "see less" : "see more"}</span>
              <span className="ml-1 text-base">
                {mobileReviewsExpanded ? "▴" : "▾"}
              </span>
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white px-5 pb-0 pt-3 sm:px-5 sm:pb-5 lg:px-6">
        <div className="mx-auto grid max-w-[1600px] items-center gap-0 overflow-hidden bg-white lg:grid-cols-[1.2fr_1fr]">
          <div className="flex h-full flex-col justify-center bg-white px-1 py-2 sm:px-6 sm:py-8 lg:px-0 lg:py-10">
            <div className="mb-4 sm:mb-6 flex items-start justify-start">
              <span className="text-[2.3rem] font-black leading-[0.8] tracking-[-0.08em] sm:text-[3.4rem] lg:text-[5.2rem]">
                <span className="inline-block text-[#e10098]">C</span>
                <span className="inline-block text-[#00b5ff]">H</span>
                <span className="inline-block text-[#ffb400]">R</span>
                <span className="inline-block text-[#04c29f]">O</span>
                <span className="inline-block text-[#ff6f41]">M</span>
                <span className="inline-block text-[#6a34ff]">A</span>
                <span className="inline-block text-[#ff7f00]"> </span>
                <span className="inline-block text-black">R</span>
                <span className="inline-block text-gray-500">U</span>
                <span className="inline-block text-[#ff7f00]">S</span>
                <span className="inline-block text-[#00b3b3]">H</span>
              </span>
            </div>

            <h2 className="mb-4 text-[1.3rem] leading-[0.75] tracking-[0.04em] text-[#171717] sm:text-[2rem] lg:text-[2rem] sm:leading-[1.15]">
              <span className="inline-block mr-3">Experience</span>
              <span className="inline-block mr-3">every</span>
              <span className="inline-block mr-3">view</span>
              <br className="mt-1" />
              <span className="inline-block mr-3 mt-2 sm:mt-0">like</span>
              <span className="inline-block mr-3 mt-2 sm:mt-0">never</span>
              <span className="inline-block mt-2 sm:mt-0">before</span>
            </h2>

            <div className="mt-1 sm:mt-5 grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <span className="relative h-7 w-7 overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
                  <span className="absolute left-[3px] top-[3px] h-3.5 w-3.5 rounded-full bg-[#00d7ff]" />
                  <span className="absolute right-[3px] top-[3px] h-3.5 w-3.5 rounded-full bg-[#ffd84d]" />
                  <span className="absolute bottom-[3px] left-[3px] h-3.5 w-3.5 rounded-full bg-[#ff4d7a]" />
                  <span className="absolute bottom-[3px] right-[3px] h-3.5 w-3.5 rounded-full bg-[#33d17a]" />
                </span>
                <span className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[#1a1a1a] md:text-[0.82rem] lg:text-[0.9rem]">
                  Advanced Color
                  <br />
                  Vision Technology
                </span>
              </div>

              <div className="flex items-center gap-3 lg:-ml-24">
                <span className="relative h-7 w-7 overflow-hidden rounded-full border border-[#1b1b1b] bg-[#111111] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
                  <span className="absolute inset-[3px] rounded-full border border-white/10 bg-[#0b0b0b]" />
                  <span className="absolute left-[7px] top-[7px] h-3.5 w-3 rounded-[0.45rem] border border-[#2a2a2a] bg-[#dfeaf0]/90" />
                  <span className="absolute right-[7px] top-[7px] h-3.5 w-3 rounded-[0.45rem] border border-[#2a2a2a] bg-[#dfeaf0]/90" />
                  <span className="absolute left-[6px] top-[11px] h-1 w-3.5 rounded-full bg-[#1a1a1a]" />
                  <span className="absolute right-[6px] top-[11px] h-1 w-3.5 rounded-full bg-[#1a1a1a]" />
                  <span className="absolute left-1/2 top-[10px] h-2 w-1 -translate-x-1/2 rounded-full bg-[#1a1a1a]" />
                  <span className="absolute inset-1/2 h-[6px] w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1a1a1a]" />
                </span>
                <span className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[#1a1a1a] md:text-[0.82rem] lg:text-[0.9rem]">
                  Precision Optical
                  <br />
                  Performance
                </span>
              </div>
            </div>
          </div>

          <div className="relative mt-3 min-h-[220px] max-h-[360px] bg-[#dfeee9] sm:mt-0">
            <img
              src={chromaSectionImage}
              alt="Chroma Rush experience"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Certificates Strip */}
      {heroCertificateBadges.length > 0 && (
        <section className="bg-[#ffffff] py-8">
          <style>{BADGE_MARQUEE_STYLE}</style>
          <div className="flex w-full flex-col-reverse items-center gap-6 px-4 lg:flex-row lg:items-center">
            <div className="w-full rounded-2xl bg-gradient-to-r from-[#b0fc53] to-[#8dff03] px-6 py-5 text-gray-600 lg:max-w-[34rem]">
              <h3 className="text-center text-3xl font-extrabold leading-tight lg:text-left">
                Premium Eyewear brands.
              </h3>
              <p className="mt-1 text-center text-xl font-medium lg:text-left">
                Discover the Difference in Every Detail.
              </p>
            </div>

            <div className="relative w-full overflow-hidden pb-2 lg:pl-2">
              <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-14 bg-gradient-to-r from-white via-white/90 to-transparent" />
              <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-14 bg-gradient-to-l from-white via-white/90 to-transparent" />
              {(() => {
                const MIN_PER_HALF = 10;
                const repeatCount = Math.max(
                  1,
                  Math.ceil(MIN_PER_HALF / heroCertificateBadges.length),
                );
                const half = Array.from(
                  { length: heroCertificateBadges.length * repeatCount },
                  (_, i) =>
                    heroCertificateBadges[i % heroCertificateBadges.length],
                );
                const marqueeItems = [...half, ...half];
                return (
                  <div className="hero-badge-marquee-track items-start gap-20 pr-2 items-center">
                    {marqueeItems.map((badgeImage, index) => (
                      <div
                        key={`${badgeImage}-${index}`}
                        className="flex w-30 flex-col items-center"
                      >
                        <div className="flex h-30 w-40 items-center justify-center overflow-hidden rounded-lg bg-white">
                          <img
                            src={resolveMediaUrl(badgeImage)}
                            alt={`Certificate badge ${(index % heroCertificateBadges.length) + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </section>
      )}

      <section className="mt-8 bg-white px-3 pb-8 pt-2 sm:px-4 lg:px-5">
        <div className="mx-auto grid max-w-[1600px] gap-5 md:grid-cols-2">
          <Link
            to="/products?women-best-sellers"
            className="group relative block h-[420px] overflow-hidden rounded-none border border-[#e8e8e8] bg-[#f2f2f2] shadow-[0_18px_42px_rgba(17,17,17,0.06)] sm:h-[500px] lg:h-[680px]"
            aria-label="Explore Women's Bestseller"
          >
            <img
              src={femaleCollectionImage}
              alt="Women's Bestseller"
              loading="lazy"
              className="h-full w-[calc(100%+10px)] -translate-x-[5px] object-cover"
            />
            {/* <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-black/15 to-transparent" /> */}
            <div className="absolute inset-x-0 bottom-6 flex justify-center px-4">
              <span className="inline-flex items-center justify-center rounded-full bg-white/90 px-7 py-3 text-base font-semibold text-[#171717] shadow-[0_6px_18px_rgba(0,0,0,0.12)] backdrop-blur-sm sm:text-lg">
                Women&apos;s Bestseller
              </span>
            </div>
          </Link>

          <Link
            to="/products?men-best-sellers"
            className="group relative block h-[420px] overflow-hidden rounded-none border border-[#e8e8e8] bg-[#f2f2f2] shadow-[0_18px_42px_rgba(17,17,17,0.06)] sm:h-[500px] lg:h-[680px]"
            aria-label="Explore Men's Bestseller"
          >
            <img
              src={maleCollectionImage}
              alt="Men's Bestseller"
              loading="lazy"
              className="h-full w-[calc(100%+10px)] -translate-x-[5px] object-cover"
            />
            {/* <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-black/15 to-transparent" /> */}
            <div className="absolute inset-x-0 bottom-6 flex justify-center px-4">
              <span className="inline-flex items-center justify-center rounded-full bg-white/90 px-7 py-3 text-base font-semibold text-[#171717] shadow-[0_6px_18px_rgba(0,0,0,0.12)] backdrop-blur-sm sm:text-lg">
                Men&apos;s Bestseller
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="mt-8 relative flex min-h-[300px] items-center overflow-hidden bg-[#111111] md:min-h-[340px]">
        <div className="absolute inset-0 bg-black/30" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10 pt-8 text-white sm:px-8 lg:px-10 lg:pb-12 lg:pt-10">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="max-w-xl">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80 sm:text-sm">
                Style That Moves With You.
              </p>
              <h3 className="text-3xl font-black uppercase tracking-[-0.06em] text-white sm:text-4xl lg:text-5xl">
                Your Satisfaction Comes First{" "}
                <span className="text-[#68a300] text-4xl">.</span>
              </h3>
              <p className="mt-4 max-w-xl text-sm text-white/80 sm:text-base">
                We bring you stylish, high-quality products for everyday life,
                making it easy to find what you love and feel good about every
                purchase.
              </p>
            </div>

            <div className="mb-8 sm:mb-4 lg:pt-8">
              <div className="space-y-3 rounded-2xl p-4 backdrop-blur-[2px] sm:p-5 sm:space-y-4">
                {[
                  "Free Shipping",
                  "Cash on Delivery in all Pakistan",
                  "100% Money Back Guaranteed",
                  "Quality Assured",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm font-medium text-white/90 sm:text-base"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/15 text-[10px] text-white">
                      ✓
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center px-4">
          <Link
            to="/customer-protection"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white/90 transition hover:text-white"
          >
            Learn about Our Customer Protection
            <span aria-hidden="true" className="text-lg leading-none">
              &gt;
            </span>
          </Link>
        </div>
      </section>

      <section className="mt-12 mb-6 bg-white px-4 pb-6 pt-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px] rounded-[2.3rem] bg-[#EEFFDE] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <img
              src="/assets/logos/Logo.png"
              alt="Naashpati"
              className="h-9 w-auto sm:h-12 lg:h-16"
            />
          </div>

          <p className="mt-5 text-center text-[1.15rem] font-medium uppercase tracking-[-0.04em] text-[#171717] sm:text-[1.5rem] lg:text-[2.4rem]">
            BEAUTY LIES IN THE GOOD WE DO
          </p>
          <p className="mt-0 text-center text-[1.15rem] font-medium uppercase tracking-[-0.04em] text-[#171717] sm:text-[1.5rem] lg:text-[2.4rem]">
            CHARITY STARTS WITH US
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-5 lg:mt-2 lg:flex-row lg:items-end lg:gap-8">
            <div className="flex w-full max-w-md flex-col items-center text-center text-[#171717]">
              <p className="text-center text-[1rem] font-medium leading-[1.35] sm:text-[1.35rem]">
                Supporting meaningful causes and spreading hope to communities
                that need it most.
              </p>
              <Link
                to="/charity"
                className="mt-8 inline-flex items-center justify-center text-base font-semibold text-[#68a300] transition hover:text-[#000000] sm:text-lg"
              >
                Learn more <span className="ml-2 text-xl" aria-hidden="true">›</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {lensesProducts.length > 0 && (
        <section className="bg-white px-6 pb-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex items-center justify-between border-b border-gray-900 pb-4">
              <h2
                className="text-xl font-semibold text-gray-900"
                style={{ fontFamily: "Poppins, sans-serif, Inter, system-ui" }}
              >
                Contact Lenses
              </h2>
              <Link
                to="/products?lenses=true"
                className="text-sm font-semibold text-gray-600 hover:text-gray-900"
              >
                View all
              </Link>
            </div>

            {lensesProductsLoading ? (
              <p className="text-center text-gray-500">
                Loading contact lenses...
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {visibleLensesProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>

                {canLoadMoreLensesProducts && (
                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleLensesProductCount((count) =>
                          Math.min(
                            count + LENSES_PRODUCTS_BATCH_SIZE,
                            lensesProducts.length,
                          ),
                        )
                      }
                      className="inline-flex items-center justify-center border border-[#232323] bg-[#232323] px-4 py-2 text-[14px] font-semibold text-white transition hover:bg-white hover:text-black"
                    >
                      Load more
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      <section className="bg-[#ffffff] px-0 py-14 sm:px-0 lg:px-0">
        <div className="mx-auto w-full max-w-[100vw]">
          <h2 className="mb-8 flex items-center justify-center gap-3 text-center text-[1.5rem] font-semibold uppercase tracking-[-0.06em] text-[#393939] sm:text-[2rem] lg:text-[2.2rem]">
            <span>SHOP OUR</span>
            <img
              src="/assets/logos/sr-IG.avif"
              alt="Instagram logo"
              className="h-[1.4em] w-auto rounded-[0.2em] object-contain"
            />
          </h2>

          {shopOurInstagramItems.length > 0 && (
            <div
              className={`grid gap-0 ${
                shopOurInstagramItems.length === 1
                  ? "grid-cols-1"
                  : shopOurInstagramItems.length === 2
                    ? "grid-cols-2 sm:grid-cols-4"
                    : "grid-cols-3 sm:grid-cols-4"
              }`}
            >
              {shopOurInstagramItems.map((item, index) => {
                const productPath = `/products/${item.productSlug || item.productId}`;
                return (
                  <Link
                    to={productPath}
                    key={`${item.image}-${index}`}
                    className={[
                      "group relative overflow-hidden bg-white",
                      shopOurInstagramItems.length === 1
                        ? "aspect-square w-full"
                        : "aspect-square w-full",
                    ].join(" ")}
                    aria-label="Open product details"
                  >
                    <img
                      src={item.image}
                      alt="Shop our Instagram feature"
                      loading="lazy"
                      className="h-full w-full rounded-none object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60 opacity-0 group-hover:opacity-100">
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="h-10 w-10 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.24)]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
                        <circle cx="12" cy="12" r="4.2" />
                        <circle
                          cx="17.2"
                          cy="6.8"
                          r="1.1"
                          fill="currentColor"
                          stroke="none"
                        />
                      </svg>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="bg-white px-6 pb-16 pt-6">
        <div className="mx-auto max-w-7xl rounded-md bg-[#ffffff] px-4 py-6 sm:px-6">
          <h2
            className="mb-4 text-center text-2xl font-bold text-gray-700"
            style={{ fontFamily: "Poppins, sans-serif, Inter, system-ui" }}
          >
            FAQ
          </h2>

          <div className="divide-y divide-gray-200 bg-white">
            {HOME_FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;

              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFaqIndex((current) =>
                        current === index ? -1 : index,
                      )
                    }
                    className="flex w-full items-center justify-between px-3 py-3 text-left text-sm font-bold text-gray-700 transition hover:bg-gray-50 sm:px-4"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <MdRemove className="h-5 w-5 text-[#68a300]" />
                    ) : (
                      <MdAdd className="h-5 w-5 text-gray-500" />
                    )}
                  </button>

                  <div
                    className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="min-h-0">
                      <div className="border-t border-gray-100 bg-white px-3 py-3 text-xs leading-6 text-gray-600 sm:px-4 sm:text-sm">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
