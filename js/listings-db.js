// ==========================================
// LISTINGS DATABASE HELPERS (Supabase)
// Loaded after supabase.js on every page that reads or writes listings.
// ==========================================
(function () {
  const client = window.supabaseClient;

  // Database row (snake_case) -> object used by the pages (camelCase)
  function mapListing(row) {
    return {
      id: row.id,
      type: row.type,
      name: row.name,
      category: row.category,
      campus: row.campus,
      location: row.location,
      date: row.date,
      description: row.description || "",
      photos: Array.isArray(row.photos) ? row.photos : [],
      contactEmail: row.contact_email || "",
      contactNumber: row.contact_number || "",
      postedBy: row.posted_by || "",
      ownerId: row.owner_id,
      ownerEmail: (row.owner_email || "").toLowerCase(),
      status: row.status || "Available",
      claimedByName: row.claimed_by_name || "",
      claimedByEmail: row.claimed_by_email || "",
      returnedToName: row.returned_to_name || "",
      returnedToEmail: row.returned_to_email || "",
      createdAt: row.created_at,
    };
  }

  window.ListingsDB = {
    async getAll() {
      const { data, error } = await client
        .from("listings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data.map(mapListing);
    },

    async getById(id) {
      const { data, error } = await client
        .from("listings")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      return data ? mapListing(data) : null;
    },

    async getByOwnerEmail(email) {
      const { data, error } = await client
        .from("listings")
        .select("*")
        .eq("owner_email", email.trim().toLowerCase())
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data.map(mapListing);
    },

    async create(item) {
      const { data, error } = await client
        .from("listings")
        .insert({
          type: item.type,
          name: item.name,
          category: item.category,
          campus: item.campus,
          location: item.location,
          date: item.date,
          description: item.description,
          photos: item.photos,
          contact_email: item.contactEmail,
          contact_number: item.contactNumber,
          posted_by: item.postedBy,
          owner_id: item.ownerId,
          owner_email: item.ownerEmail,
          status: "Available",
        })
        .select()
        .single();

      if (error) throw error;
      return mapListing(data);
    },

    async setStatus(id, status) {
      const { data, error } = await client
        .from("listings")
        .update({ status: status })
        .eq("id", id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("You are not allowed to update this listing.");
      }
    },

    // Poster approved a claim
    async markClaimed(id, name, email) {
      const { data, error } = await client
        .from("listings")
        .update({
          status: "Claimed",
          claimed_by_name: name,
          claimed_by_email: email,
        })
        .eq("id", id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("You are not allowed to update this listing.");
      }
    },

    // Poster hands the item back to its owner
    async markReturned(id, name, email) {
      const { data, error } = await client
        .from("listings")
        .update({
          status: "Returned",
          returned_to_name: name,
          returned_to_email: email,
        })
        .eq("id", id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("You are not allowed to update this listing.");
      }
    },

    // The claim was not the real owner: make the item available again
    async markUnclaimed(id) {
      const { data, error } = await client
        .from("listings")
        .update({
          status: "Available",
          claimed_by_name: null,
          claimed_by_email: null,
          returned_to_name: null,
          returned_to_email: null,
        })
        .eq("id", id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("You are not allowed to update this listing.");
      }
    },

    async remove(id) {
      const { data, error } = await client
        .from("listings")
        .delete()
        .eq("id", id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("You are not allowed to delete this listing.");
      }
    },
  };
})();
