import { useRef } from "react";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { resolveMediaUrl } from "../../../utils/mediaUrl";

const SalesTab = ({
  saleOffers,
  saleOfferForm,
  editingSaleOffer,
  setSaleOfferForm,
  saleOfferBannerPreview,
  setSaleOfferBannerFile,
  setSaleOfferBannerPreview,
  products,
  uploadingSaleOfferBanner,
  handleSaleOfferProductToggle,
  handleSaveSaleOffer,
  handleEditSaleOffer,
  resetSaleOfferForm,
  handleDeleteSaleOffer,
}) => {
  const formRef = useRef(null);
  const listedProductIds = new Set(products.map((product) => product._id));
  const selectedProductsOutsideList = (editingSaleOffer?.products || []).filter(
    (product) => product && !listedProductIds.has(product._id || product),
  );
  const availableProducts = [
    ...products,
    ...selectedProductsOutsideList.map((product) =>
      typeof product === "string" ? { _id: product, name: "Selected product" } : product,
    ),
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Sales Offers</h2>
          <p className="mt-1 text-sm text-gray-500">
            Create clickable home banners using products that already exist in
            the catalog.
          </p>
        </div>
        <span className="rounded-full bg-green-50 px-3 py-1 text-sm font-semibold text-green-700">
          {saleOffers.length} offer{saleOffers.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[380px,1fr]">
        <div ref={formRef} className="rounded-lg border bg-gray-50 p-5">
          <h3 className="mb-4 text-xl font-semibold">
            {editingSaleOffer ? "Edit Sale Offer" : "Add Sale Offer"}
          </h3>
          <form className="space-y-4" onSubmit={handleSaveSaleOffer}>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Sale Name
              </label>
              <input
                type="text"
                value={saleOfferForm.saleName}
                onChange={(e) =>
                  setSaleOfferForm((prev) => ({
                    ...prev,
                    saleName: e.target.value,
                  }))
                }
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                placeholder="Summer Sale"
                required
              />
              <div className="mt-2 flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">
                  Sale Name Color
                </label>
                <input
                  type="color"
                  value={saleOfferForm.saleNameColor}
                  onChange={(e) =>
                    setSaleOfferForm((prev) => ({
                      ...prev,
                      saleNameColor: e.target.value,
                    }))
                  }
                  className="h-8 w-12 cursor-pointer rounded border border-gray-300 bg-white p-1"
                  aria-label="Pick sale name color"
                />
                <span className="text-xs text-gray-500">
                  {saleOfferForm.saleNameColor}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Product Name
              </label>
              <input
                type="text"
                value={saleOfferForm.productName}
                onChange={(e) =>
                  setSaleOfferForm((prev) => ({
                    ...prev,
                    productName: e.target.value,
                  }))
                }
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                placeholder="Premium Glasses"
              />
              <div className="mt-2 flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">
                  Product Name Color
                </label>
                <input
                  type="color"
                  value={saleOfferForm.productNameColor}
                  onChange={(e) =>
                    setSaleOfferForm((prev) => ({
                      ...prev,
                      productNameColor: e.target.value,
                    }))
                  }
                  className="h-8 w-12 cursor-pointer rounded border border-gray-300 bg-white p-1"
                  aria-label="Pick product name color"
                />
                <span className="text-xs text-gray-500">
                  {saleOfferForm.productNameColor}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Product Description
              </label>
              <textarea
                value={saleOfferForm.productDescription}
                onChange={(e) =>
                  setSaleOfferForm((prev) => ({
                    ...prev,
                    productDescription: e.target.value,
                  }))
                }
                rows={3}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                placeholder="Describe this product"
              />
              <div className="mt-2 flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">
                  Description Color
                </label>
                <input
                  type="color"
                  value={saleOfferForm.productDescriptionColor}
                  onChange={(e) =>
                    setSaleOfferForm((prev) => ({
                      ...prev,
                      productDescriptionColor: e.target.value,
                    }))
                  }
                  className="h-8 w-12 cursor-pointer rounded border border-gray-300 bg-white p-1"
                  aria-label="Pick product description color"
                />
                <span className="text-xs text-gray-500">
                  {saleOfferForm.productDescriptionColor}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Banner
              </label>
              {saleOfferBannerPreview && (
                <img
                  src={saleOfferBannerPreview}
                  alt="Sale banner preview"
                  className="mb-3 h-32 w-full rounded-lg object-cover"
                />
              )}
              <input
                key={editingSaleOffer?._id || "new"}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (!file) return;

                  setSaleOfferBannerFile(file);
                  e.target.value = "";
                  const reader = new FileReader();
                  reader.onload = (event) =>
                    setSaleOfferBannerPreview(event.target.result);
                  reader.readAsDataURL(file);
                }}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Display Order
              </label>
              <input
                type="number"
                min="0"
                value={saleOfferForm.displayOrder}
                onChange={(e) =>
                  setSaleOfferForm((prev) => ({
                    ...prev,
                    displayOrder: e.target.value,
                  }))
                }
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={Boolean(saleOfferForm.enableShadow)}
                onChange={(e) =>
                  setSaleOfferForm((prev) => ({
                    ...prev,
                    enableShadow: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span className="font-medium">Enable Shadow on Banner</span>
            </label>

            {Boolean(saleOfferForm.enableShadow) && (
              <div className="space-y-3 rounded border border-gray-200 bg-white p-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-gray-600">
                    Shadow Color
                  </label>
                  <input
                    type="color"
                    value={saleOfferForm.shadowColor || "#000000"}
                    onChange={(e) =>
                      setSaleOfferForm((prev) => ({
                        ...prev,
                        shadowColor: e.target.value,
                      }))
                    }
                    className="h-8 w-12 cursor-pointer rounded border border-gray-300 bg-white p-1"
                    aria-label="Pick shadow color"
                  />
                  <span className="text-xs text-gray-500">
                    {saleOfferForm.shadowColor || "#000000"}
                  </span>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-gray-600">
                      Shadow Volume
                    </label>
                    <span className="text-xs text-gray-500">
                      {Number(saleOfferForm.shadowOpacity || 0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={Number(saleOfferForm.shadowOpacity || 0)}
                    onChange={(e) =>
                      setSaleOfferForm((prev) => ({
                        ...prev,
                        shadowOpacity: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-green-600"
                    aria-label="Set shadow volume"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  Existing Products
                </label>
                <span className="text-xs text-gray-500">
                  {saleOfferForm.productIds.length} selected
                </span>
              </div>
              <div className="max-h-72 space-y-2 overflow-y-auto rounded border bg-white p-3">
                {availableProducts.map((product) => (
                  <label
                    key={product._id}
                    className="flex cursor-pointer items-center gap-3 rounded p-2 hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={saleOfferForm.productIds.includes(product._id)}
                      onChange={() => handleSaleOfferProductToggle(product._id)}
                      className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                    />
                    <img
                      src={resolveMediaUrl(
                        product.image ||
                          product.thumbnail ||
                          product.images?.[0]?.url ||
                          product.images?.[0],
                      )}
                      alt={product.name}
                      className="h-11 w-11 flex-none rounded border border-gray-200 object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-700">
                        {product.name}
                      </span>
                      <span className="block truncate text-xs text-gray-400">
                        {product.lenses
                          ? "Lenses"
                          : product.category || "Product"}
                      </span>
                    </span>
                  </label>
                ))}

                {availableProducts.length === 0 && (
                  <p className="py-6 text-center text-sm text-gray-400">
                    No products available yet.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={uploadingSaleOfferBanner}
                className="flex items-center space-x-2 rounded bg-[#68a300] px-4 py-2 text-white hover:bg-[#5f9600] disabled:opacity-60"
              >
                {editingSaleOffer ? <FaEdit /> : <FaPlus />}
                <span>
                  {uploadingSaleOfferBanner
                    ? "Saving..."
                    : editingSaleOffer ? "Save Changes" : "Add Sale Offer"}
                </span>
              </button>
              {editingSaleOffer && (
                <button
                  type="button"
                  disabled={uploadingSaleOfferBanner}
                  onClick={resetSaleOfferForm}
                  className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {saleOffers.map((offer) => (
              <div
                key={offer._id}
                className="overflow-hidden rounded-xl border bg-white shadow-sm"
              >
                <img
                  src={resolveMediaUrl(offer.banner)}
                  alt={offer.name}
                  className="h-44 w-full object-cover"
                />
                <div className="space-y-4 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {offer.saleName || offer.name || "Sale Offer"}
                      </h3>
                      {offer.productName && (
                        <p className="mt-1 text-sm font-medium text-gray-700">
                          {offer.productName}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-gray-500">
                        Order: {offer.displayOrder || 0}
                      </p>
                      {offer.productDescription && (
                        <p className="mt-2 text-sm text-gray-600 line-clamp-3">
                          {offer.productDescription}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-gray-500">
                        {(offer.products || []).length} product
                        {(offer.products || []).length === 1 ? "" : "s"}
                      </p>
                      <p className="mt-1 text-xs font-medium text-gray-500">
                        Shadow: {offer.enableShadow ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        disabled={uploadingSaleOfferBanner}
                        onClick={() => {
                          handleEditSaleOffer(offer);
                          formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                        className="text-green-700 hover:text-green-900 disabled:opacity-60"
                        aria-label={`Edit ${offer.saleName || offer.name || "sale offer"}`}
                      >
                        <FaEdit />
                      </button>
                      <button
                        type="button"
                        disabled={uploadingSaleOfferBanner}
                        onClick={() => handleDeleteSaleOffer(offer._id)}
                        className="text-red-600 hover:text-red-900 disabled:opacity-60"
                        aria-label={`Delete ${offer.saleName || offer.name || "sale offer"}`}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(offer.products || []).slice(0, 6).map((product) => (
                      <span
                        key={product._id || product}
                        className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600"
                      >
                        {product.name || "Product"}
                      </span>
                    ))}
                    {(offer.products || []).length > 6 && (
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
                        +{(offer.products || []).length - 6} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {saleOffers.length === 0 && (
              <div className="rounded-xl border border-dashed p-8 text-center text-gray-400 xl:col-span-2">
                No sale offers yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesTab;
