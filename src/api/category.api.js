import api from './api';

export const getCategories = async () => {
    const response = await api.get('/categories');
    return response.data;
};

export const createCategory = async (categoryData) => {
    const response = await api.post('/categories', categoryData);
    return response.data;
};

export const deleteCategory = async (id) => {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
};

export const reorderCategories = async (orderedIds) => {
    const response = await api.put('/categories/reorder', { orderedIds });
    return response.data;
};
