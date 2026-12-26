import api from './api';

export const getProducts = async (params) => {
    const response = await api.get('/products', { params });
    return response.data;
};

export const getProductBySlug = async (slug) => {
    const response = await api.get(`/products/${slug}`);
    return response.data;
};

export const createProduct = async (productData) => {
    const response = await api.post('/products', productData);
    return response.data;
};

export const updateProduct = async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData);
    return response.data;
};

export const deleteProduct = async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
};

export const updateProductsCategory = async (productIds, category) => {
    const response = await api.put('/products/bulk/category', { productIds, category });
    return response.data;
};

export const toggleProductStatus = async (id) => {
    const response = await api.patch(`/products/${id}/status`);
    return response.data;
};

export const reorderProducts = async (orderedIds) => {
    const response = await api.put('/products/reorder', { orderedIds });
    return response.data;
};

export const moveProductToTop = async (id) => {
    const response = await api.patch(`/products/${id}/top`);
    return response.data;
};

export const getExclusiveProducts = async () => {
    const response = await api.get('/products', { params: { exclusive: true } });
    return response.data;
};
