function ownerSummary(owner) {
  return { id: String(owner._id ?? owner), name: owner.name };
}

/** Explore / my-items list rows. */
export function toItemSummary(item) {
  return {
    id: String(item._id),
    title: item.title,
    category: item.category,
    condition: item.condition,
    imageUrl: item.imageUrl ?? null,
    status: item.status,
    owner: ownerSummary(item.owner),
    createdAt: item.createdAt,
  };
}

/** Item detail page: everything a viewer (owner or not) may see. */
export function toItemDetail(item) {
  return {
    ...toItemSummary(item),
    description: item.description,
    availabilityNote: item.availabilityNote,
    lendingInstructions: item.lendingInstructions ?? null,
    updatedAt: item.updatedAt,
  };
}
