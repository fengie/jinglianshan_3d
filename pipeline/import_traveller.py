"""Build the gallery visitor from an original FBX in an unattended editor."""
import os
import hashlib
from pathlib import Path
import unreal as ue

folder = "/Game/Generated/Visitor"
verify = os.environ.get("JLS_PHASE") == "verify"
def fibre_texture():
    path=Path(__file__).with_name("IndigoFibre.png")
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    dest=folder+"/IndigoFibre"
    if not verify and not ue.EditorAssetLibrary.does_asset_exist(dest):
        task=ue.AssetImportTask()
        for key,value in dict(filename=str(path),destination_path=folder,
                              automated=True,replace_existing=False,save=False).items():
            task.set_editor_property(key,value)
        ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
        image=ue.load_asset(dest)
        if not isinstance(image,ue.Texture2D):
            raise ValueError("Missing hair texture")
        ue.EditorAssetLibrary.set_metadata_tag(image,"SourceDigest",digest)
        if not ue.EditorAssetLibrary.save_loaded_asset(image,only_if_is_dirty=False):
            raise ValueError("Hair texture save failed")
    image=ue.load_asset(dest)
    if not isinstance(image,ue.Texture2D) or ue.EditorAssetLibrary.get_metadata_tag(image,"SourceDigest")!=digest:
        raise ValueError("Stale hair texture. Regenerate in a clean workspace.")
    return image


def make_dye(name, roughness):
    library = ue.MaterialEditingLibrary
    material = ue.AssetToolsHelpers.get_asset_tools().create_asset(
        name, folder, ue.Material, ue.MaterialFactoryNew())
    if not material:
        raise RuntimeError("Expected a clean generated asset folder")
    material.set_editor_property("two_sided", True)
    if name=="Indigo_locks":
        dye=library.create_material_expression(material,ue.MaterialExpressionTextureSample,-400,-100)
        dye.set_editor_property("texture",fibre_texture())
    else:
        dye = library.create_material_expression(material, ue.MaterialExpressionVertexColor, -400, -100)
    matte = library.create_material_expression(material, ue.MaterialExpressionConstant, -400, 150)
    matte.set_editor_property("r", roughness)
    for node, prop in ((dye, ue.MaterialProperty.MP_BASE_COLOR), (matte, ue.MaterialProperty.MP_ROUGHNESS)):
        if not library.connect_material_property(node, "", prop):
            raise RuntimeError("Disconnected vertex paint")
    library.layout_material_expressions(material)
    library.recompile_material(material)
    return material


def import_character(name, expression, length, bones):
    source = Path(__file__).resolve().with_name(name + ".fbx")
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    existing = ue.EditorAssetLibrary.does_asset_exist(folder + "/" + name)
    if verify or existing:
        mesh = ue.load_asset(folder + "/" + name)
        if ue.EditorAssetLibrary.get_metadata_tag(mesh, "SourceDigest") != digest:
            raise ValueError("Stale visitor. Regenerate in a clean workspace.")
    else:
        task = ue.AssetImportTask()
        options = ue.FbxImportUI()
        for key, value in dict(automated_import_should_detect_type=False,
                               mesh_type_to_import=ue.FBXImportType.FBXIT_SKELETAL_MESH,
                               import_as_skeletal=True, import_mesh=True, import_animations=True,
                               import_materials=False, import_textures=False, create_physics_asset=False).items():
            options.set_editor_property(key, value)
        options.skeletal_mesh_import_data.set_editor_property("import_morph_targets", True)
        options.skeletal_mesh_import_data.set_editor_property("vertex_color_import_option", ue.VertexColorImportOption.REPLACE)
        for key, value in dict(filename=str(source), destination_path=folder, automated=True,
                               replace_existing=True, save=True, options=options).items():
            task.set_editor_property(key, value)
        ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
        assets = [ue.load_asset(path) for path in task.imported_object_paths]
        ue.log("JLS_IMPORT " + str([obj.get_class().get_name() for obj in assets]))
        mesh, = [obj for obj in assets if isinstance(obj, ue.SkeletalMesh)]
    # The FBX factory reports only the primary mesh on this engine. Resolve and
    # save both side products explicitly before considering this cookable.
    anim = ue.load_asset(folder + "/" + name + "_Anim")
    if not isinstance(anim, ue.AnimSequence):
        raise ValueError("Missing imported sequence")
    if anim.get_editor_property("skeleton") != mesh.get_editor_property("skeleton"):
        raise ValueError("Mismatched skeleton")
    morphs = {target.get_name() for target in mesh.get_editor_property("morph_targets")}
    required = {"Blink", expression}
    if name == "Keeper":
        required.update(("Notice", "Delight"))
    if not required <= morphs:
        raise ValueError(f"Missing expression controls, found {sorted(morphs)}")
    duration = anim.get_play_length()
    if abs(duration - length) > .04:
        raise ValueError(f"Unexpected animation length {duration}")
    component = ue.SkeletalMeshComponent()
    component.set_skeletal_mesh_asset(mesh)
    if component.get_num_bones() != bones or str(component.get_bone_name(0)) != "Root":
        raise ValueError(f"Wrong hierarchy {component.get_num_bones()} {component.get_bone_name(0)}")
    slots = mesh.get_editor_property("materials")
    expected={"Woven_jade","Brushed_enamel"}
    if name=="Keeper":
        expected.add("Indigo_locks")
    if len(slots)!=len(expected) or {str(s.get_editor_property("imported_material_slot_name")).replace(" ","_") for s in slots}!=expected:
        raise ValueError(f"Expected {sorted(expected)}, found {len(slots)} surface slots")
    for i, slot in enumerate(slots):
        key = str(slot.get_editor_property("imported_material_slot_name")).replace(" ", "_")
        if verify:
            material = slot.get_editor_property("material_interface")
            if not material or material.get_name() != key or not material.get_editor_property("two_sided"):
                raise ValueError(f"Missing dye {key}, got {material}")
        else:
            material = ue.load_asset(folder + "/" + key) if ue.EditorAssetLibrary.does_asset_exist(folder + "/" + key) else make_dye(
                key, {"Brushed_enamel":.86,"Indigo_locks":.61,"Woven_jade":.5}[key])
            material.set_editor_property("used_with_skeletal_mesh", True)
            material.set_editor_property("used_with_morph_targets", True)
            slot.set_editor_property("material_interface", material)
            slots[i] = slot
            if not ue.EditorAssetLibrary.save_loaded_asset(material, only_if_is_dirty=False):
                raise RuntimeError(key)
        if key=="Indigo_locks" and fibre_texture() not in ue.MaterialEditingLibrary.get_used_textures(material):
            raise ValueError("Missing hair sampler")
    if not verify:
        mesh.set_editor_property("materials", slots)
        ue.EditorAssetLibrary.set_metadata_tag(mesh, "SourceDigest", digest)
        for asset in (mesh.get_editor_property("skeleton"), anim, mesh):
            if not ue.EditorAssetLibrary.save_loaded_asset(asset, only_if_is_dirty=False):
                raise RuntimeError(asset.get_path_name())
    ue.log(f"JLS_MESH {mesh.get_path_name()} {anim.get_path_name()} {duration}")


import_character("Traveller", "Welcome", 3.0, 26)
import_character("Keeper", "FollowLight", 5.0, 25)

sound_path = folder + "/Chimes"
wav = Path(__file__).resolve().with_name("Chimes.wav")
checksum = hashlib.sha256(wav.read_bytes()).hexdigest()
if not verify and not ue.EditorAssetLibrary.does_asset_exist(sound_path):
    audio = ue.AssetImportTask()
    for key, value in dict(filename=str(wav), destination_path=folder, automated=True,
                           replace_existing=False, save=False).items():
        audio.set_editor_property(key, value)
    ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([audio])
    wave = ue.load_asset(sound_path)
    if not isinstance(wave, ue.SoundWave):
        raise ValueError("Chime import failed")
    ue.EditorAssetLibrary.set_metadata_tag(wave, "SourceDigest", checksum)
    if not ue.EditorAssetLibrary.save_loaded_asset(wave, only_if_is_dirty=False):
        raise ValueError("Chime save failed")
wave = ue.load_asset(sound_path)
if not isinstance(wave, ue.SoundWave) or ue.EditorAssetLibrary.get_metadata_tag(wave, "SourceDigest") != checksum:
    raise ValueError("Missing chime or source mismatch")

light_path = folder + "/SilkLight"
if not verify and not ue.EditorAssetLibrary.does_asset_exist(light_path):
    light = ue.AssetToolsHelpers.get_asset_tools().create_asset("SilkLight",folder,ue.Material,ue.MaterialFactoryNew())
    light.set_editor_property("shading_model",ue.MaterialShadingModel.MSM_UNLIT)
    light.set_editor_property("used_with_instanced_static_meshes", True)
    library = ue.MaterialEditingLibrary
    node = library.create_material_expression(light, ue.MaterialExpressionVectorParameter, -300, 0)
    node.set_editor_property("parameter_name", "Color")
    node.set_editor_property("default_value", ue.LinearColor(1,1,1,1))
    if not library.connect_material_property(node, "", ue.MaterialProperty.MP_EMISSIVE_COLOR):
        raise RuntimeError("Missing background colour input")
    library.recompile_material(light)
    if not ue.EditorAssetLibrary.save_loaded_asset(light, only_if_is_dirty=False):
        raise RuntimeError("Background material save failed")
light = ue.load_asset(light_path)
if not light or not light.get_editor_property("used_with_instanced_static_meshes"):
    raise ValueError("Background material cannot be instanced")
ue.log("JLS_READY Traveller Keeper Chimes")
