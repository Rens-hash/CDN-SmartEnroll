import { supabase } from '../lib/supabase'
import { RequirementDefinition } from '../types'

type RequirementDefinitionInput = Pick<
  RequirementDefinition,
  | 'name'
  | 'description'
  | 'required_for_new'
  | 'required_for_old'
  | 'required_for_transferee'
  | 'required_for_returning'
  | 'is_active'
>

/**
 * Get all requirement definitions
 */
export const getAllRequirements = async () => {
  const { data, error } = await supabase
    .from('requirement_definitions')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw error
  return data as RequirementDefinition[]
}

/**
 * Get requirement by ID
 */
export const getRequirementById = async (id: string) => {
  const { data, error } = await supabase
    .from('requirement_definitions')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as RequirementDefinition
}

/**
 * Create new requirement
 */
export const createRequirement = async (requirement: RequirementDefinitionInput) => {
  const { data, error } = await supabase
    .from('requirement_definitions')
    .insert(requirement)
    .select()
    .single()

  if (error) throw error
  return data as RequirementDefinition
}

/**
 * Update requirement
 */
export const updateRequirement = async (
  id: string,
  updates: Partial<RequirementDefinitionInput>
) => {
  const { data, error } = await supabase
    .from('requirement_definitions')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as RequirementDefinition
}

/**
 * Delete requirement
 */
export const deleteRequirement = async (id: string) => {
  const { error } = await supabase
    .from('requirement_definitions')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Toggle requirement active status
 */
export const toggleRequirementStatus = async (id: string, isActive: boolean) => {
  const { data, error } = await supabase
    .from('requirement_definitions')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as RequirementDefinition
}
