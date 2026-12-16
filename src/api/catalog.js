export function formatMoney(amount, currency = 'INR') {
  const num = Number(amount || 0)
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num)
  } catch {
    return `₹${num.toFixed(2)}`
  }
}

export function normalizeCategory(doc) {
  if (!doc) return null
  return {
    _id: doc._id,
    id: doc.slug || doc._id,
    name: doc.name,
    slug: doc.slug,
    description: doc.description || '',
    image: doc.image || '',
    imageMen: doc.imageMen || '',
    imageWomen: doc.imageWomen || '',
    parent: doc.parent || null,
    parentId: typeof doc.parent === 'object' && doc.parent ? doc.parent._id : doc.parent || null,
    ancestors: Array.isArray(doc.ancestors) ? doc.ancestors : [],
    children: Array.isArray(doc.children) ? doc.children.map(normalizeCategory) : [],
    audience: doc.audience || 'unisex',
    isActive: doc.isActive !== false,
    sortOrder: doc.sortOrder ?? 0,
  }
}

export function normalizeProduct(doc) {
  if (!doc) return null
  const images = Array.isArray(doc.images) ? doc.images : []
  const primaryImage = (images.find((img) => img.isPrimary) || images[0])?.url || ''
  const basePrice = Number(doc.basePrice ?? doc.price ?? 0)
  const salePrice =
    doc.salePrice !== null && doc.salePrice !== undefined ? Number(doc.salePrice) : null
  const effectivePrice =
    salePrice !== null && salePrice < basePrice ? salePrice : basePrice

  const variants = Array.isArray(doc.variants) ? doc.variants : []
  const options = Array.isArray(doc.options) ? doc.options : []
  const sizeOption = options.find((o) => o.name.toLowerCase() === 'size')
  const sizes = sizeOption?.values?.length ? sizeOption.values : ['One size']

  const categoryName =
    typeof doc.category === 'object' && doc.category !== null
      ? doc.category.name
      : doc.categoryName || 'Uncategorized'
  const categorySlug =
    typeof doc.category === 'object' && doc.category !== null ? doc.category.slug : ''
  const categoryId =
    typeof doc.category === 'object' && doc.category !== null ? doc.category._id : doc.category
  const subCategoryName =
    typeof doc.subCategory === 'object' && doc.subCategory !== null
      ? doc.subCategory.name
      : doc.subCategoryName || ''
  const subCategorySlug =
    typeof doc.subCategory === 'object' && doc.subCategory !== null ? doc.subCategory.slug : ''
  const subCategoryId =
    typeof doc.subCategory === 'object' && doc.subCategory !== null
      ? doc.subCategory._id
      : doc.subCategory || null
  const categoryAudience =
    typeof doc.category === 'object' && doc.category !== null ? doc.category.audience || 'unisex' : 'unisex'
  const rawGender = doc.gender || 'unisex'
  const effectiveGender =
    rawGender !== 'unisex'
      ? rawGender
      : categoryAudience !== 'unisex'
        ? categoryAudience
        : 'unisex'

  const soldOut = []
  if (doc.hasVariants && variants.length > 0 && sizeOption) {
    for (const val of sizeOption.values) {
      const hasStock = variants.some(
        (v) =>
          v.isActive !== false &&
          v.stock > 0 &&
          v.optionValues?.some(
            (ov) => ov.name.toLowerCase() === 'size' && ov.value === val
          )
      )
      if (!hasStock) soldOut.push(val)
    }
  } else if (!doc.hasVariants && (doc.stock ?? 0) <= 0) {
    soldOut.push(...sizes)
  }

  return {
    _id: doc._id,
    id: doc.slug || doc._id,
    slug: doc.slug || doc._id,
    name: doc.name,
    price: effectivePrice,
    basePrice,
    salePrice,
    discountPercent: doc.discountPercent ?? 0,
    currency: doc.currency || 'INR',
    category: categoryName,
    categorySlug,
    categoryId,
    subCategory: subCategoryName,
    subCategorySlug,
    subCategoryId,
    brand: typeof doc.brand === 'object' && doc.brand !== null ? doc.brand.name : 'Doris',
    brandId: typeof doc.brand === 'object' && doc.brand !== null ? doc.brand._id : doc.brand || '',
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    rating: Number(doc.ratingsAverage ?? doc.rating ?? 0),
    ratingsCount: Number(doc.ratingsCount ?? 0),
    image: primaryImage,
    images,
    description: doc.description || '',
    shortDescription: doc.shortDescription || '',
    stock: Number(doc.stock ?? 0),
    hasVariants: Boolean(doc.hasVariants),
    options,
    variants,
    sizes,
    soldOut,
    inStock: doc.inStock !== undefined ? Boolean(doc.inStock) : Number(doc.stock ?? 0) > 0,
    isFeatured: Boolean(doc.isFeatured),
    gender: effectiveGender,
    status: doc.status || 'active',
    shape: 'suit',
    tone: ['#e9e3da', '#cfc6ba'],
  }
}
